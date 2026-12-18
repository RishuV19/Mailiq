// src/config/db.js
// PostgreSQL connection pool. All queries use parameterized statements to prevent SQL injection.

import pg from 'pg';
import env from './env.js';

const { Pool } = pg;

const isLocalDb = (env.DATABASE_URL || '').includes('localhost') || (env.DATABASE_URL || '').includes('127.0.0.1');

const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 25000,
    ssl: isLocalDb ? false : { rejectUnauthorized: false },
});

pool.on('error', (err) => {
    console.error('❌ Unexpected PostgreSQL pool error:', err.message);
});

const TRANSIENT_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'EPIPE', '57P01', '57P03']);

/**
 * Execute a parameterized SQL query with single-retry resilience for serverless DB cold starts.
 * @param {string} text - SQL query with $1, $2 placeholders
 * @param {Array} params - Query parameters
 */
export const query = async (text, params) => {
    try {
        return await pool.query(text, params);
    } catch (err) {
        const msg = err?.message || '';
        const isTransient = TRANSIENT_CODES.has(err?.code) || msg.includes('Connection terminated') || msg.includes('timeout');
        if (isTransient) {
            return await pool.query(text, params);
        }
        throw err;
    }
};

export const getClient = () => pool.connect();

export default pool;
