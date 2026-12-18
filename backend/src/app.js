// src/app.js
// Express application assembly: all middleware and routes registered here.

import express from 'express';
import cookieParser from 'cookie-parser';
import { helmetMiddleware, corsMiddleware, globalRateLimiter } from './middlewares/security.middleware.js';
import authRoutes from './routes/auth.routes.js';
import gmailRoutes from './routes/gmail.routes.js';
import triageRoutes from './routes/triage.routes.js';
import { processPendingCalls } from './services/scheduler.service.js';
import pool from './config/db.js';

const app = express();

// Trust reverse proxy headers (Vercel / Render) for accurate rate-limiting IP
app.set('trust proxy', 1);

// ─── Global Security Middleware ───────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.options('*', corsMiddleware); // Pre-flight CORS for all routes
app.use(globalRateLimiter);

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' })); // Limit body size to prevent DoS
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        return res.status(200).json({
            status: 'ok',
            service: 'mailiq-api',
            database: 'connected',
            timestamp: new Date().toISOString(),
        });
    } catch (err) {
        return res.status(503).json({
            status: 'degraded',
            service: 'mailiq-api',
            database: 'disconnected',
            error: err.message,
            timestamp: new Date().toISOString(),
        });
    }
});

// ─── Scheduled Calls Cron Endpoint (for Vercel Cron / external schedulers) ───
app.get('/api/cron/process-calls', async (req, res) => {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
        await processPendingCalls();
        return res.status(200).json({ ok: true, checkedAt: new Date().toISOString() });
    } catch (err) {
        console.error('[Cron] Failed to process pending calls:', err.message);
        return res.status(500).json({ error: 'Failed to process scheduled calls.' });
    }
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/gmail', gmailRoutes);
app.use('/api/triage', triageRoutes);

// ─── 404 Handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.path} not found.` });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'An unexpected error occurred.' });
});

export default app;
