// src/services/twilio.service.js
// Initiates voice calls via a Python subprocess (scripts/make_call.py).
// Credentials are passed as env vars — no Twilio npm package required.

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import env from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Absolute path to the Python call script (backend/scripts/make_call.py)
const CALL_SCRIPT = path.resolve(__dirname, '../../scripts/make_call.py');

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
        .replace(/[<>&"']/g, '')          // Remove XML-special chars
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
 * Run the Python make_call.py script as a child process.
 * Credentials are injected via environment variables — never via CLI args.
 *
 * @param {string} toPhoneNumber - E.164 recipient phone number
 * @param {string} message       - The spoken message text
 * @returns {Promise<string>}    - Resolves to the Twilio Call SID
 */
const runPythonCall = (toPhoneNumber, message) => {
    return new Promise((resolve, reject) => {
        // Inherit all process env vars and add call-specific ones
        const childEnv = {
            ...process.env,
            TWILIO_ACCOUNT_SID: env.TWILIO_ACCOUNT_SID || '',
            TWILIO_AUTH_TOKEN: env.TWILIO_AUTH_TOKEN || '',
            TWILIO_PHONE_NUMBER: env.TWILIO_PHONE_NUMBER || '',
            CALL_TO: toPhoneNumber,
            CALL_MESSAGE: message,
        };

        const proc = spawn('python', [CALL_SCRIPT], {
            env: childEnv,
            stdio: ['ignore', 'pipe', 'pipe'],  // stdin off, capture stdout+stderr
        });

        let stdout = '';
        let stderr = '';

        proc.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
        proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

        proc.on('error', (err) => {
            // python not found on PATH
            if (err.code === 'ENOENT') {
                reject(new Error(
                    'Python not found. Install Python and run: pip install twilio'
                ));
            } else {
                reject(new Error(`Failed to start Python process: ${err.message}`));
            }
        });

        proc.on('close', (code) => {
            stdout = stdout.trim();
            stderr = stderr.trim();

            if (stdout.startsWith('SID:')) {
                const sid = stdout.slice(4).trim();
                resolve(sid);
            } else if (stdout.startsWith('ERROR:')) {
                const detail = stdout.slice(6).trim();
                reject(new Error(detail || 'Unknown error from Python call script'));
            } else if (code !== 0) {
                // Unexpected exit — surface stderr if available
                const detail = stderr || stdout || `Python exited with code ${code}`;
                reject(new Error(detail));
            } else {
                reject(new Error(`Unexpected output from call script: "${stdout}"`));
            }
        });
    });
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

    const sid = await runPythonCall(toPhoneNumber, message);
    console.log(`📞 Call initiated via Python script. SID: ${sid}, To: ${toPhoneNumber}`);
    return sid;
};
