// src/routes/gmail.routes.js
// Gmail OAuth2 flow and email fetching endpoints.

import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../middlewares/security.middleware.js';
import { getAuthUrl, exchangeCodeAndStoreTokens, fetchEmails } from '../services/gmail.service.js';
import { query } from '../config/db.js';

const router = Router();

/**
 * GET /api/gmail/auth
 * Redirects the user to Google's OAuth2 consent screen.
 * Requires the user to be authenticated (to embed userId in state parameter).
 */
router.get('/auth', requireAuth, (req, res) => {
    const authUrl = getAuthUrl();
    // Append userId as state parameter so callback can associate tokens with user
    const urlWithState = `${authUrl}&state=${req.user.userId}`;
    return res.redirect(urlWithState);
});

/**
 * GET /api/gmail/callback
 * OAuth2 callback: exchanges code for tokens, stores them, redirects to frontend.
 */
router.get('/callback', async (req, res) => {
    const { code, state: userId, error } = req.query;

    if (error) {
        return res.redirect(`${process.env.FRONTEND_URL}/dashboard?gmail_error=${encodeURIComponent(error)}`);
    }

    if (!code || !userId) {
        return res.status(400).json({ error: 'Missing authorization code or state.' });
    }

    try {
        const { email } = await exchangeCodeAndStoreTokens(code, userId);
        return res.redirect(`${process.env.FRONTEND_URL}/dashboard?gmail_connected=true&email=${encodeURIComponent(email)}`);
    } catch (err) {
        console.error('Gmail callback error:', err.message);
        return res.redirect(`${process.env.FRONTEND_URL}/dashboard?gmail_error=token_exchange_failed`);
    }
});

/**
 * GET /api/gmail/emails
 * Fetches emails from the authenticated user's Gmail inbox.
 * Returns emails with sender grouping metadata.
 */
router.get('/emails', requireAuth, async (req, res) => {
    const maxResults = Math.min(parseInt(req.query.limit) || 50, 100);

    try {
        const emails = await fetchEmails(req.user.userId, maxResults);
        return res.status(200).json({ emails });
    } catch (err) {
        if (err.message === 'GMAIL_NOT_CONNECTED') {
            return res.status(403).json({
                error: 'Gmail not connected. Please authorize Gmail access first.',
                code: 'GMAIL_NOT_CONNECTED',
            });
        }
        console.error('Email fetch error:', err.message);
        return res.status(500).json({ error: 'Failed to fetch emails.' });
    }
});

/**
 * GET /api/gmail/status
 * Returns whether the user has connected their Gmail account.
 */
router.get('/status', requireAuth, asyncHandler(async (req, res) => {
    const result = await query(
        'SELECT gmail_email, updated_at FROM gmail_tokens WHERE user_id = $1',
        [req.user.userId]
    );
    const connected = result.rows.length > 0;
    return res.status(200).json({
        connected,
        email: connected ? result.rows[0].gmail_email : null,
    });
}));

/**
 * DELETE /api/gmail/disconnect
 * Removes the user's stored Gmail tokens so they can reconnect with a different account.
 */
router.delete('/disconnect', requireAuth, asyncHandler(async (req, res) => {
    await query(
        'DELETE FROM gmail_tokens WHERE user_id = $1',
        [req.user.userId]
    );
    return res.status(200).json({ message: 'Gmail disconnected successfully.' });
}));


/**
 * GET /api/gmail/filters
 * Returns the user's keyword filter headings.
 */
router.get('/filters', requireAuth, asyncHandler(async (req, res) => {
    const result = await query(
        'SELECT id, keyword, heading FROM keyword_filters WHERE user_id = $1 ORDER BY created_at ASC',
        [req.user.userId]
    );
    return res.status(200).json({ filters: result.rows });
}));

/**
 * POST /api/gmail/filters
 * Creates a new keyword → heading filter mapping.
 */
router.post('/filters', requireAuth, asyncHandler(async (req, res) => {
    const { keyword, heading } = req.body;
    if (!keyword?.trim() || !heading?.trim()) {
        return res.status(400).json({ error: 'Both keyword and heading are required.' });
    }
    const sanitizedKeyword = keyword.trim().toLowerCase().slice(0, 100);
    const sanitizedHeading = heading.trim().slice(0, 100);

    const result = await query(
        `INSERT INTO keyword_filters (user_id, keyword, heading)
     VALUES ($1, $2, $3)
     RETURNING id, keyword, heading`,
        [req.user.userId, sanitizedKeyword, sanitizedHeading]
    );
    return res.status(201).json({ filter: result.rows[0] });
}));

/**
 * DELETE /api/gmail/filters/:id
 * Removes a keyword filter. Scoped to the authenticated user.
 */
router.delete('/filters/:id', requireAuth, asyncHandler(async (req, res) => {
    await query(
        'DELETE FROM keyword_filters WHERE id = $1 AND user_id = $2',
        [req.params.id, req.user.userId]
    );
    return res.status(200).json({ message: 'Filter removed.' });
}));

export default router;
