// src/middlewares/auth.middleware.js
// Verifies the JWT stored in the HttpOnly cookie and populates req.user.

import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Middleware to protect authenticated routes.
 * Reads JWT from 'mailiq_session' HttpOnly cookie.
 */
export const requireAuth = (req, res, next) => {
    const token = req.cookies?.mailiq_session;

    if (!token) {
        return res.status(401).json({ error: 'Authentication required. No session cookie found.' });
    }

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        req.user = decoded; // { userId, firebaseUid, phone, iat, exp }
        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Session expired. Please log in again.' });
        }
        return res.status(401).json({ error: 'Invalid session token.' });
    }
};

/**
 * Helper to issue a JWT and set it as an HttpOnly secure cookie.
 */
export const issueSessionCookie = (res, payload) => {
    const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

    res.cookie('mailiq_session', token, {
        httpOnly: true,            // Not accessible via JavaScript (prevents XSS token theft)
        secure: env.NODE_ENV === 'production', // HTTPS only in production
        sameSite: 'lax',           // Allows top-level OAuth redirects while protecting against CSRF
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
        path: '/',
    });

    return token;
};
