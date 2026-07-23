// src/services/gmail.service.js
// Gmail API integration: OAuth2 URL generation, token storage/refresh, and email fetching.

import { google } from 'googleapis';
import { query } from '../config/db.js';
import env from '../config/env.js';

const getOAuthClient = () => {
    return new google.auth.OAuth2(
        env.GOOGLE_CLIENT_ID,
        env.GOOGLE_CLIENT_SECRET,
        env.GOOGLE_REDIRECT_URI
    );
};

/**
 * Generate the OAuth2 authorization URL for Gmail access.
 */
export const getAuthUrl = () => {
    const oAuth2Client = getOAuthClient();
    return oAuth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent', // Force refresh_token on every consent
        scope: [
            'https://www.googleapis.com/auth/gmail.readonly',
            'https://www.googleapis.com/auth/userinfo.email',
        ],
    });
};

/**
 * Exchange authorization code for tokens and store them in PostgreSQL.
 */
export const exchangeCodeAndStoreTokens = async (code, userId) => {
    const oAuth2Client = getOAuthClient();
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    // Get the Gmail email address for this user
    const oauth2 = google.oauth2({ version: 'v2', auth: oAuth2Client });
    const { data } = await oauth2.userinfo.get();

    await query(
        `INSERT INTO gmail_tokens (user_id, access_token, refresh_token, expiry_date, gmail_email)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id)
     DO UPDATE SET
       access_token = EXCLUDED.access_token,
       refresh_token = COALESCE(EXCLUDED.refresh_token, gmail_tokens.refresh_token),
       expiry_date = EXCLUDED.expiry_date,
       gmail_email = EXCLUDED.gmail_email,
       updated_at = NOW()`,
        [userId, tokens.access_token, tokens.refresh_token, tokens.expiry_date, data.email]
    );

    return { email: data.email };
};

/**
 * Get an authenticated Gmail client for a user, auto-refreshing tokens.
 */
const getAuthenticatedClient = async (userId) => {
    const result = await query(
        'SELECT access_token, refresh_token, expiry_date FROM gmail_tokens WHERE user_id = $1',
        [userId]
    );

    if (!result.rows.length) {
        throw new Error('GMAIL_NOT_CONNECTED');
    }

    const { access_token, refresh_token, expiry_date } = result.rows[0];
    const oAuth2Client = getOAuthClient();
    oAuth2Client.setCredentials({ access_token, refresh_token, expiry_date });

    // Auto-refresh handler: persist new access token
    oAuth2Client.on('tokens', async (tokens) => {
        if (tokens.access_token) {
            await query(
                `UPDATE gmail_tokens
         SET access_token = $1, expiry_date = $2, updated_at = NOW()
         WHERE user_id = $3`,
                [tokens.access_token, tokens.expiry_date, userId]
            );
        }
    });

    return oAuth2Client;
};

/**
 * Parse raw Gmail message headers into a flat object.
 */
const parseHeaders = (headers) => {
    const result = {};
    if (!headers) return result;
    for (const { name, value } of headers) {
        result[name.toLowerCase()] = value;
    }
    return result;
};

/**
 * Extract body from Gmail message parts. Prioritizes text/html over text/plain.
 */
const extractBody = (payload) => {
    if (!payload) return '';
    if (payload.body?.data) {
        return Buffer.from(payload.body.data, 'base64').toString('utf-8');
    }
    
    if (payload.parts) {
        // Priority 1: text/html
        for (const part of payload.parts) {
            if (part.mimeType === 'text/html' && part.body?.data) {
                return Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
        }
        
        // Priority 2: Look into nested multipart structures (e.g. multipart/alternative)
        for (const part of payload.parts) {
            if (part.mimeType.startsWith('multipart/')) {
                const nestedHtml = extractBody(part);
                if (nestedHtml) return nestedHtml;
            }
        }
        
        // Priority 3: Fallback to text/plain
        for (const part of payload.parts) {
            if (part.mimeType === 'text/plain' && part.body?.data) {
                return Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
        }
    }
    return '';
};

/**
 * Fetch the latest emails from the user's Gmail inbox.
 * Returns up to `maxResults` emails with sender, subject, body, and headers.
 */
export const fetchEmails = async (userId, maxResults = 50) => {
    const auth = await getAuthenticatedClient(userId);
    const gmail = google.gmail({ version: 'v1', auth });

    const listRes = await gmail.users.messages.list({
        userId: 'me',
        maxResults,
        labelIds: ['INBOX'],
    });

    const messages = listRes.data.messages || [];

    const emails = await Promise.all(
        messages.map(async ({ id }) => {
            const msgRes = await gmail.users.messages.get({
                userId: 'me',
                id,
                format: 'full',
            });
            const msg = msgRes.data;
            const headers = parseHeaders(msg.payload?.headers);
            const body = extractBody(msg.payload);

            return {
                id: msg.id,
                threadId: msg.threadId,
                snippet: msg.snippet,
                sender: headers['from'] || '',
                senderEmail: (headers['from'] || '').match(/<(.+)>/)?.[1] || headers['from'] || '',
                subject: headers['subject'] || '(No Subject)',
                date: headers['date'] || '',
                body,
                headers: {
                    'list-unsubscribe': headers['list-unsubscribe'] || null,
                    'precedence': headers['precedence'] || null,
                },
            };
        })
    );

    return emails;
};
