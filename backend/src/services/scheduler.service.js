// src/services/scheduler.service.js
// Runs a cron job every minute to fire Twilio calls for emails whose
// deadline is within 3 hours. After a call fires, marks the email as
// 'called' in triage_results so the frontend reflects the correct state.

import cron from 'node-cron';
import { query } from '../config/db.js';
import { initiateDeadlineCall } from './twilio.service.js';
import { logCallTrigger } from './circuitbreaker.service.js';

/**
 * Process all pending scheduled calls whose fire_at time has passed.
 * Called by the cron job every minute.
 */
export const processPendingCalls = async () => {
    let pending;
    try {
        const result = await query(
            `SELECT sc.id, sc.user_id, sc.phone, sc.subject, sc.sender_email,
                    sc.fire_at, sc.gmail_message_id
             FROM scheduled_calls sc
             WHERE sc.status = 'pending'
               AND sc.fire_at <= NOW()
             ORDER BY sc.fire_at ASC
             LIMIT 20`,
            []
        );
        pending = result.rows;
    } catch (err) {
        console.error('[Scheduler] DB query error:', err.message);
        return;
    }

    for (const call of pending) {
        try {
            // Mark as processing first to prevent duplicate execution
            await query(
                "UPDATE scheduled_calls SET status = 'processing', updated_at = NOW() WHERE id = $1 AND status = 'pending'",
                [call.id]
            );

            const callSid = await initiateDeadlineCall(call.phone, call.subject);
            await logCallTrigger(call.user_id, call.sender_email, call.subject);

            await query(
                "UPDATE scheduled_calls SET status = 'done', call_sid = $1, updated_at = NOW() WHERE id = $2",
                [callSid, call.id]
            );

            // Mark the email as called in triage_results so the UI updates on next load
            if (call.gmail_message_id) {
                await query(
                    `UPDATE triage_results
                     SET called = TRUE, updated_at = NOW()
                     WHERE user_id = $1 AND gmail_message_id = $2`,
                    [call.user_id, call.gmail_message_id]
                ).catch(err => console.error('[Scheduler] Failed to mark email as called:', err.message));
            }

            console.log(`[Scheduler] ✅ Called ${call.phone} for: "${call.subject}" (sid: ${callSid})`);
        } catch (err) {
            console.error(`[Scheduler] ❌ Call failed for scheduled_call ${call.id}:`, err.message);
            await query(
                "UPDATE scheduled_calls SET status = 'failed', updated_at = NOW() WHERE id = $1",
                [call.id]
            ).catch(() => { });
        }
    }
};

/**
 * Start the cron job. Runs every minute.
 * Register this once during server startup.
 */
export const startScheduler = () => {
    cron.schedule('* * * * *', async () => {
        await processPendingCalls();
    });
    console.log('⏰ Call scheduler started — checks every minute for upcoming deadlines');
};
