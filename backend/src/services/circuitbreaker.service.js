// src/services/circuitbreaker.service.js
// Velocity check for Twilio calls: max 2 calls per sender per 24-hour rolling window.
// Protects users from harassment/spam by the same sender.

import { query } from '../config/db.js';

const MAX_CALLS_PER_SENDER = 2;
const WINDOW_HOURS = 24;

/**
 * Check if a Twilio call is allowed for a given user + sender combination.
 * Returns true if allowed, false if the circuit is open (limit exceeded).
 *
 * @param {string} userId - The MailIQ user's UUID
 * @param {string} senderEmail - The sender's email address
 * @returns {Promise<boolean>} - true = allowed, false = blocked
 */
export const isCallAllowed = async (userId, senderEmail) => {
    const result = await query(
        `SELECT COUNT(*) AS call_count
     FROM call_logs
     WHERE user_id = $1
       AND sender_email = $2
       AND triggered_at > NOW() - INTERVAL '${WINDOW_HOURS} hours'`,
        [userId, senderEmail]
    );

    const callCount = parseInt(result.rows[0].call_count, 10);
    return callCount < MAX_CALLS_PER_SENDER;
};

/**
 * Log a Twilio call trigger in the database (for circuit breaker tracking).
 *
 * @param {string} userId
 * @param {string} senderEmail
 * @param {string} subject
 */
export const logCallTrigger = async (userId, senderEmail, subject) => {
    await query(
        `INSERT INTO call_logs (user_id, sender_email, subject)
     VALUES ($1, $2, $3)`,
        [userId, senderEmail, subject || null]
    );
};
