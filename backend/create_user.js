import bcrypt from 'bcryptjs';
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('./.env') });

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
});

async function main() {
    const phone = '+918294854966';
    const password = 'password123';
    
    console.log(`Hashing password for ${phone}...`);
    const hash = await bcrypt.hash(password, 12);
    
    console.log(`Inserting into DB...`);
    const query = `
        INSERT INTO users (firebase_uid, phone, password_hash, is_registered)
        VALUES ($1, $2, $3, TRUE)
        ON CONFLICT (phone)
        DO UPDATE SET password_hash = EXCLUDED.password_hash, is_registered = TRUE
        RETURNING id;
    `;
    
    // using a dummy firebase_uid since they will login with password directly
    const uid = 'dummy_uid_' + Date.now();
    
    const res = await pool.query(query, [uid, phone, hash]);
    console.log(`User created/updated! ID: ${res.rows[0].id}`);
    
    pool.end();
}

main().catch(console.error);
