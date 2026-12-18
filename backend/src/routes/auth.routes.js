// src/routes/auth.routes.js
// MailIQ Authentication — Two-mode flow:
//   • New users:      Phone → OTP (Firebase) → Set Password → Session cookie
//   • Returning users: Phone + Password → Session cookie

import { Router } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcryptjs';
import admin from '../config/firebase.js';
import { query } from '../config/db.js';
import { issueSessionCookie, requireAuth } from '../middlewares/auth.middleware.js';
import { authRateLimiter, handleValidationErrors, asyncHandler } from '../middlewares/security.middleware.js';

const router = Router();
const BCRYPT_ROUNDS = 12;

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/check-user
// Check whether a phone number already has a registered account.
// Used by the frontend to decide which flow to show (register vs login).
// ─────────────────────────────────────────────────────────────────────────────
router.post(
    '/check-user',
    authRateLimiter,
    [
        body('phone')
            .isString()
            .trim()
            .notEmpty()
            .withMessage('Phone number is required'),
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        const { phone } = req.body;
        const result = await query(
            'SELECT id, is_registered FROM users WHERE phone = $1',
            [phone]
        );
        const exists = result.rows.length > 0 && result.rows[0].is_registered;
        return res.status(200).json({ exists }); // true = show password login; false = show OTP
    })
);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/register
// First-time registration: verify Firebase OTP token + set a password.
// Creates the user in PostgreSQL (or updates if partial record exists).
// ─────────────────────────────────────────────────────────────────────────────
router.post(
    '/register',
    authRateLimiter,
    [
        body('idToken')
            .isString()
            .trim()
            .notEmpty()
            .withMessage('Firebase ID token is required'),
        body('password')
            .isString()
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters'),
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        const { idToken, password } = req.body;

        // 1. Verify Firebase token
        let decodedToken;
        try {
            decodedToken = await admin.auth().verifyIdToken(idToken);
        } catch {
            return res.status(401).json({ error: 'Invalid or expired OTP token.' });
        }

        const { uid, phone_number } = decodedToken;
        if (!phone_number) {
            return res.status(400).json({ error: 'No phone number in Firebase token.' });
        }

        // 2. Hash the password
        const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);

        // 3. Upsert user — handles the case where a partial record may exist
        const result = await query(
            `INSERT INTO users (firebase_uid, phone, password_hash, is_registered)
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (phone)
       DO UPDATE SET
         firebase_uid = EXCLUDED.firebase_uid,
         password_hash = EXCLUDED.password_hash,
         is_registered = TRUE,
         updated_at = NOW()
       RETURNING id, phone`,
            [uid, phone_number, password_hash]
        );

        const user = result.rows[0];

        // 4. Issue session cookie
        issueSessionCookie(res, {
            userId: user.id,
            firebaseUid: uid,
            phone: user.phone,
        });

        return res.status(201).json({
            message: 'Account created successfully.',
            user: { id: user.id, phone: user.phone },
        });
    })
);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Returning users: phone + password → session cookie (no OTP needed).
// ─────────────────────────────────────────────────────────────────────────────
router.post(
    '/login',
    authRateLimiter,
    [
        body('phone')
            .isString()
            .trim()
            .notEmpty()
            .withMessage('Phone number is required'),
        body('password')
            .isString()
            .notEmpty()
            .withMessage('Password is required'),
    ],
    handleValidationErrors,
    asyncHandler(async (req, res) => {
        const { phone, password } = req.body;

        // 1. Look up by phone
        const result = await query(
            'SELECT id, firebase_uid, phone, password_hash, is_registered FROM users WHERE phone = $1',
            [phone]
        );

        const user = result.rows[0];

        // Use generic error to avoid phone number enumeration
        const genericError = { error: 'Invalid phone number or password.' };

        if (!user || !user.is_registered || !user.password_hash) {
            return res.status(401).json(genericError);
        }

        // 2. Verify password (constant-time compare via bcryptjs)
        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) {
            return res.status(401).json(genericError);
        }

        // 3. Issue session cookie
        issueSessionCookie(res, {
            userId: user.id,
            firebaseUid: user.firebase_uid,
            phone: user.phone,
        });

        return res.status(200).json({
            message: 'Login successful.',
            user: { id: user.id, phone: user.phone },
        });
    })
);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────────────────────────────────────
router.post('/logout', requireAuth, (req, res) => {
    res.clearCookie('mailiq_session', { path: '/' });
    return res.status(200).json({ message: 'Logged out successfully.' });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────────────────────────────────────
router.get('/me', requireAuth, async (req, res) => {
    try {
        const result = await query(
            'SELECT id, phone, is_registered, created_at FROM users WHERE id = $1',
            [req.user.userId]
        );
        if (!result.rows.length) {
            return res.status(404).json({ error: 'User not found.' });
        }
        return res.status(200).json({ user: result.rows[0] });
    } catch {
        return res.status(500).json({ error: 'Failed to fetch user profile.' });
    }
});

export default router;
