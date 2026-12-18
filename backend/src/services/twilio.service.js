// src/services/twilio.service.js
// Initiates voice calls via Twilio's REST API using native Node.js fetch.
// Zero Python runtime or external Twilio SDK required in production.

import env from '../config/env.js';

const MAX_SUBJECT_LENGTH = 50;

/**
 * Sanitize the email subject for safe TwiML speech output.
 * - Empty/null subject → "Deadline"
 * - Subject > 50 chars → "Deadline. Please check your application."
 * - Otherwise → cleaned subject
 *
 * @param {string|null} subject
 * @returns {string}
 */
export const sanitizeSubject = (subject) => {
    if (!subject || subject.trim() === '') {
        return 'Deadline';
    }

    const cleaned = subject
        .replace(/<[^>]*>/g, '')         // Remove HTML tags
        .replace(/[<>&"']/g, '')         // Remove XML-special chars
        .trim();

    if (cleaned.length > MAX_SUBJECT_LENGTH) {
        return 'Deadline. Please check your application.';
    }

    return cleaned;
};

/**
 * Build the human-readable call message string.
 * @param {string} sanitizedSubject
 * @returns {string}
 */
const buildCallMessage = (sanitizedSubject) =>
    `check mail, you have reached your deadline. ${sanitizedSubject}.`;

/**
 * Place a voice call directly via Twilio's Calls REST API.
 *
 * @param {string} toPhoneNumber - E.164 recipient phone number
 * @param {string} message       - The spoken message text
 * @returns {Promise<string>}    - Resolves to the Twilio Call SID
 */
const placeTwilioCall = async (toPhoneNumber, message) => {
    const accountSid = (env.TWILIO_ACCOUNT_SID || '').trim();
    const authToken = (env.TWILIO_AUTH_TOKEN || '').trim();
    const fromNumber = (env.TWILIO_PHONE_NUMBER || '').trim();

    const missing = [];
    if (!accountSid) missing.push('TWILIO_ACCOUNT_SID');
    if (!authToken) missing.push('TWILIO_AUTH_TOKEN');
    if (!fromNumber) missing.push('TWILIO_PHONE_NUMBER');
    if (!toPhoneNumber) missing.push('CALL_TO');

    if (missing.length > 0) {
        throw new Error(`Missing Twilio configuration: ${missing.join(', ')}`);
    }

    const safeMessage = (message || 'Urgent deadline alert. Please check your email immediately.')
        .replace(/&/g, 'and')
        .replace(/[<>"']/g, '')
        .trim();

    const twiml = `<Response><Say voice="alice">${safeMessage}</Say></Response>`;

    const body = new URLSearchParams({
        To: toPhoneNumber,
        From: fromNumber,
        Twiml: twiml,
    });

    const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Calls.json`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.sid) {
        throw new Error(data.message || `Twilio API returned HTTP ${response.status}`);
    }

    return data.sid;
};

/**
 * Initiate a voice call to a user's phone number.
 *
 * @param {string} toPhoneNumber - The user's verified phone number (E.164 format)
 * @param {string} subject       - Raw email subject (will be sanitized)
 * @returns {Promise<string>}    - Twilio Call SID
 */
export const initiateDeadlineCall = async (toPhoneNumber, subject) => {
    const sanitizedSubject = sanitizeSubject(subject);
    const message = buildCallMessage(sanitizedSubject);

    const sid = await placeTwilioCall(toPhoneNumber, message);
    console.log(`📞 Call initiated via Twilio REST API. SID: ${sid}, To: ${toPhoneNumber}`);
    return sid;
};
