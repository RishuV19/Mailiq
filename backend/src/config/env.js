// src/config/env.js
// Validates all required environment variables at startup using Zod.
// The server will refuse to start if any required variables are missing or malformed.

import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.string().default('3001'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().url('FRONTEND_URL must be a valid URL'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FIREBASE_SERVICE_ACCOUNT: z.string().min(1, 'FIREBASE_SERVICE_ACCOUNT JSON string is required'),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  GOOGLE_CLIENT_SECRET: z.string().min(1, 'GOOGLE_CLIENT_SECRET is required'),
  GOOGLE_REDIRECT_URI: z.string().url('GOOGLE_REDIRECT_URI must be a valid URL'),
  GEMINI_API_KEY: z.string().default(''),  // Optional — AI triage disabled if empty
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
  TWILIO_ACCOUNT_SID: z.string().default(''),   // Required for calls — validated at call time
  TWILIO_AUTH_TOKEN: z.string().default(''),     // Required for calls — validated at call time
  TWILIO_PHONE_NUMBER: z.string().default(''),   // Required for calls — validated at call time
});

let env;
try {
  env = envSchema.parse(process.env);
} catch (error) {
  console.error('\n❌ Invalid environment variables:\n');
  if (error.errors) {
    error.errors.forEach((e) => {
      console.error(`  → ${e.path.join('.')}: ${e.message}`);
    });
  }
  console.error('\nPlease fix the above errors in your .env file and restart.\n');
  process.exit(1);
}

export default env;
