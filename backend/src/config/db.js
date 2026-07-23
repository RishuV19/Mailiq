// src/config/db.js
// PostgreSQL connection pool. All queries use parameterized statements to prevent SQL injection.

import pg from 'pg';
import env from './env.js';

const { Pool } = pg;

const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
    console.error('❌ Unexpected PostgreSQL pool error:', err.message);
});

/**
 * Execute a parameterized SQL query.
 * @param {string} text - SQL query with $1, $2 placeholders
 * @param {Array} params - Query parameters
 */
export const query = (text, params) => pool.query(text, params);

export const getClient = () => pool.connect();

export default pool;
