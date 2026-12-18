// src/middlewares/security.middleware.js
// Applies all global security middleware: helmet, CORS, rate-limiting, and body sanitization.

import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { validationResult } from 'express-validator';
import env from '../config/env.js';

// --- Helmet: secure HTTP response headers ---
export const helmetMiddleware = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'"],
        },
    },
    crossOriginEmbedderPolicy: false,
});

// --- CORS: allow verified frontend origin and same-deployment Vercel previews ---
const allowedOrigins = new Set(
    [
        env.FRONTEND_URL,
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
        process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null,
    ].filter(Boolean)
);

export const corsMiddleware = cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true, // Required to send/receive HttpOnly cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
});

// --- Global Rate Limiter: 100 requests per 15 minutes per IP ---
export const globalRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too many requests from this IP, please try again after 15 minutes.',
    },
    skip: (req) => req.path === '/api/health', // Don't rate-limit health checks
});

// --- Strict auth rate limiter: 10 requests per 15 minutes ---
export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too many authentication attempts, please try again later.',
    },
});

// --- Validation Error Handler ---
// Call this after express-validator chains to return 400 on invalid input
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
        });
    }
    next();
};

/**
 * Wrap async Express 4 route handlers so rejected promises reach the error middleware
 * instead of hanging the HTTP request until client timeout.
 */
export const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
