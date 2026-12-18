// src/routes/triage.routes.js
// Email triage: security pre-filter → Gemini AI → persist result → schedule or immediate call.
// All triage results are stored in triage_results table so they survive page refreshes.

import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { handleValidationErrors, asyncHandler } from '../middlewares/security.middleware.js';
import { triageEmail } from '../services/ai.service.js';
import { initiateDeadlineCall } from '../services/twilio.service.js';
import { isCallAllowed, logCallTrigger } from '../services/circuitbreaker.service.js';
import { query } from '../config/db.js';

const router = Router();

// ─── Helper: parse deadline string → Date ────────────────────────────────────
const parseDeadline = (deadlineStr) => {
    if (!deadlineStr) return null;
    const d = new Date(deadlineStr);
    return isNaN(d.getTime()) ? null : d;
};

/**
 * Upsert the AI triage result for a Gmail message into triage_results.
 * Returns the stored row.
 */
const saveTriage = async (userId, gmailMessageId, triageResult, called = false) => {
    const result = await query(
        `INSERT INTO triage_results
            (user_id, gmail_message_id, is_real_deadline, action_required,
             deadline_datetime, reasoning, trigger_call, called, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
         ON CONFLICT (user_id, gmail_message_id)
         DO UPDATE SET
            is_real_deadline  = EXCLUDED.is_real_deadline,
            action_required   = EXCLUDED.action_required,
            deadline_datetime = EXCLUDED.deadline_datetime,
            reasoning         = EXCLUDED.reasoning,
            trigger_call      = EXCLUDED.trigger_call,
            called            = GREATEST(triage_results.called, EXCLUDED.called),
            updated_at        = NOW()
         RETURNING *`,
        [
            userId,
            gmailMessageId,
            triageResult.is_real_deadline,
            triageResult.action_required || null,
            triageResult.deadline_datetime || null,
            triageResult.reasoning || null,
            triageResult.trigger_call,
            called,
        ]
    );
    return result.rows[0];
};

/**
 * Mark an email as called in triage_results.
 */
const markEmailCalled = async (userId, gmailMessageId) => {
    if (!gmailMessageId) return;
    await query(
        `UPDATE triage_results
         SET called = TRUE, updated_at = NOW()
         WHERE user_id = $1 AND gmail_message_id = $2`,
        [userId, gmailMessageId]
    );
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/triage/process
 * Body: { emailId, sender, senderEmail, subject, body, headers }
 */
router.post(
    '/process',
    requireAuth,
    [
        body('senderEmail').isEmail().normalizeEmail().withMessage('Valid sender email required'),
        body('subject').isString().trim().withMessage('Subject must be a string'),
        body('body').isString().trim().notEmpty().withMessage('Email body is required'),
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        const { emailId, sender, senderEmail, subject, body: emailBody, headers = {} } = req.body;

        // ─── SECURITY PRE-FILTER ─────────────────────────────────────────────
        const lowerHeaders = Object.fromEntries(
            Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v || '').toLowerCase()])
        );
        const isBulkEmail =
            lowerHeaders['list-unsubscribe'] ||
            lowerHeaders['precedence'] === 'bulk' ||
            lowerHeaders['precedence'] === 'list' ||
            lowerHeaders['precedence'] === 'junk';

        if (isBulkEmail) {
            return res.status(200).json({
                filtered: true, reason: 'bulk_email',
                message: 'Email dropped by security pre-filter (bulk/marketing).',
            });
        }

        const emailText = `${subject} ${emailBody}`.toLowerCase();
        if (!emailText.includes('deadline')) {
            return res.status(200).json({
                filtered: true, reason: 'no_deadline_keyword',
                message: 'Email does not contain the keyword "deadline".',
            });
        }

        // ─── AI TRIAGE ───────────────────────────────────────────────────────
        let triageResult;
        try {
            triageResult = await triageEmail({
                sender: sender || senderEmail,
                subject: subject || '',
                body: emailBody,
            });
        } catch (err) {
            console.error('AI triage error:', err.message);
            return res.status(502).json({ error: 'AI triage service unavailable.', detail: err.message });
        }

        // ─── PERSIST TRIAGE RESULT ───────────────────────────────────────────
        // Save the raw AI result first (called = false). We update it to true if/when a call fires.
        if (emailId) {
            try {
                await saveTriage(req.user.userId, emailId, triageResult, false);
            } catch (err) {
                console.error('[Triage] Failed to save triage result:', err.message);
                // Non-fatal — continue
            }
        }

        // ─── CALL SCHEDULING ─────────────────────────────────────────────────
        let callSid = null;
        let callScheduled = false;
        let callBlocked = false;
        let scheduledFor = null;
        let callMode = 'none';

        if (triageResult.trigger_call) {
            // Check if this specific email was already called
            if (emailId) {
                const existingResult = await query(
                    `SELECT called FROM triage_results WHERE user_id = $1 AND gmail_message_id = $2`,
                    [req.user.userId, emailId]
                );
                if (existingResult.rows[0]?.called) {
                    callMode = 'already_called';
                    console.log(`📵 Call skipped — email ${emailId} was already called`);
                    return res.status(200).json({
                        filtered: false,
                        triage: triageResult,
                        call: { triggered: false, blocked: false, scheduled: false, scheduledFor: null, mode: 'already_called', sid: null },
                    });
                }
            }

            const allowed = await isCallAllowed(req.user.userId, senderEmail);

            if (!allowed) {
                callBlocked = true;
                console.log(`🚫 Circuit breaker: call blocked for ${senderEmail}`);
            } else {
                // Get user's phone
                const userResult = await query(
                    'SELECT phone FROM users WHERE id = $1',
                    [req.user.userId]
                );
                const userPhone = userResult.rows[0]?.phone;

                if (userPhone) {
                    const deadlineDate = parseDeadline(triageResult.deadline_datetime);
                    const now = new Date();
                    const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

                    if (deadlineDate && (deadlineDate.getTime() - now.getTime()) > THREE_HOURS_MS) {
                        // ── SCHEDULE: call at deadline - 3 hours ──────────────
                        const fireAt = new Date(deadlineDate.getTime() - THREE_HOURS_MS);
                        scheduledFor = fireAt.toISOString();

                        await query(
                            `INSERT INTO scheduled_calls
                                (user_id, sender_email, subject, phone, fire_at, deadline_at, gmail_message_id, status)
                             VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
                            [req.user.userId, senderEmail, subject, userPhone, fireAt, deadlineDate, emailId || null]
                        );

                        callScheduled = true;
                        callMode = 'scheduled';
                        console.log(`⏰ Call scheduled for ${fireAt.toISOString()} — 3h before deadline "${subject}"`);

                    } else {
                        // ── IMMEDIATE: deadline within 3h or no deadline found ─
                        callMode = deadlineDate ? 'immediate_deadline_soon' : 'immediate_no_deadline';
                        try {
                            callSid = await initiateDeadlineCall(userPhone, subject);
                            await logCallTrigger(req.user.userId, senderEmail, subject);
                            // Mark the email as called in triage_results
                            if (emailId) await markEmailCalled(req.user.userId, emailId);
                            console.log(`📞 Immediate call placed to ${userPhone} (sid: ${callSid})`);
                        } catch (err) {
                            console.error('Call error:', err.message);
                        }
                    }
                }
            }
        }

        return res.status(200).json({
            filtered: false,
            triage: triageResult,
            call: {
                triggered: triageResult.trigger_call,
                blocked: callBlocked,
                scheduled: callScheduled,
                scheduledFor,
                mode: callMode,
                sid: callSid,
            },
        });
    })
);

/**
 * GET /api/triage/results
 * Returns all persisted triage results for the current user, keyed by gmail_message_id.
 * Used by the dashboard on load to restore badge states after a page refresh.
 */
router.get('/results', requireAuth, asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT gmail_message_id, is_real_deadline, action_required,
                deadline_datetime, reasoning, trigger_call, called
         FROM triage_results
         WHERE user_id = $1
         ORDER BY updated_at DESC`,
        [req.user.userId]
    );

    // Convert to a plain object map: { gmailMessageId: triageRecord }
    const map = {};
    for (const row of result.rows) {
        map[row.gmail_message_id] = row;
    }

    return res.status(200).json({ results: map });
}));

/**
 * GET /api/triage/history
 * Returns call trigger history for the current user.
 */
router.get('/history', requireAuth, asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT sender_email, subject, triggered_at
         FROM call_logs
         WHERE user_id = $1
         ORDER BY triggered_at DESC
         LIMIT 50`,
        [req.user.userId]
    );
    return res.status(200).json({ history: result.rows });
}));

/**
 * GET /api/triage/scheduled
 * Returns all pending scheduled calls for the current user.
 */
router.get('/scheduled', requireAuth, asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT id, sender_email, subject, fire_at, deadline_at, status, created_at
         FROM scheduled_calls
         WHERE user_id = $1
         ORDER BY fire_at ASC
         LIMIT 50`,
        [req.user.userId]
    );
    return res.status(200).json({ scheduled: result.rows });
}));

export default router;
