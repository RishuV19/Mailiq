// src/services/ai.service.js
// Gemini AI email triage service.
// Client is lazy-loaded so server starts even if GEMINI_API_KEY is not yet set.

import { GoogleGenerativeAI } from '@google/generative-ai';
import env from '../config/env.js';

// Lazy client — only instantiated when a triage call is actually made
let _client = null;
const getModel = () => {
    if (!env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not configured. Add it to backend/.env to enable AI triage.');
    }
    if (!_client) {
        _client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    }
    // Use stable 'v1' endpoint with confirmed-available model
    return _client.getGenerativeModel(
        { model: env.GEMINI_MODEL || 'gemini-2.5-flash' },
        { apiVersion: 'v1' }
    );
};

// Retry a Gemini call up to maxRetries times on 429 (rate limit) errors
const withRetry = async (fn, maxRetries = 3, delayMs = 15000) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (err) {
            const is429 = err?.message?.includes('429') || err?.status === 429;
            if (is429 && attempt < maxRetries) {
                console.warn(`[Gemini] Rate limited. Retrying in ${delayMs / 1000}s (attempt ${attempt}/${maxRetries})...`);
                await new Promise(r => setTimeout(r, delayMs));
            } else {
                throw err;
            }
        }
    }
};

const TRIAGE_PROMPT = `You are an elite Email Triage Agent. Analyze the email below and output ONLY a valid JSON object with NO markdown, NO code fences, NO extra text — just the raw JSON:
{
  "is_real_deadline": boolean,
  "action_required": string | null,
  "deadline_datetime": string | null,
  "reasoning": string,
  "trigger_call": boolean
}

Rules:
- "is_real_deadline" = true only if the email requires a specific mandatory action with a precise deadline date/time.
- "deadline_datetime" = ISO 8601 string if you can determine it, otherwise null.
- "trigger_call" = true if is_real_deadline is true. Always trigger a call for any real, mandatory deadline — regardless of how far away it is. The scheduling system will handle timing.
- Ruthlessly reject promotional, marketing, newsletter, or conversational emails.`;

/**
 * Analyze an email using Gemini and determine if it contains a real deadline.
 *
 * @param {{ sender: string, subject: string, body: string }} email
 * @returns {Promise<TriageResult>}
 */
export const triageEmail = async ({ sender, subject, body }) => {
    const model = getModel();

    const prompt = `${TRIAGE_PROMPT}

---
Sender: ${sender}
Subject: ${subject}
Body:
${body.slice(0, 4000)}`;

    const result = await withRetry(() => model.generateContent(prompt));
    const rawText = result.response.text().trim();

    // Strip markdown code fences if present
    const cleaned = rawText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error(`Gemini returned non-JSON response: ${rawText.slice(0, 200)}`);
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate required fields
    const required = ['is_real_deadline', 'action_required', 'deadline_datetime', 'reasoning', 'trigger_call'];
    for (const field of required) {
        if (!(field in parsed)) {
            throw new Error(`Gemini response missing field: ${field}`);
        }
    }

    return parsed;
};
