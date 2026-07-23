// src/server.js
// HTTP server entry point: validates env, connects to DB, starts the server,
// and registers the call scheduler cron job.

import './config/env.js'; // Must be first — exits if env vars invalid
import app from './app.js';
import env from './config/env.js';
import pool from './config/db.js';
import { startScheduler } from './services/scheduler.service.js';

const PORT = parseInt(env.PORT, 10) || 3001;

const startServer = async () => {
    // Verify database connectivity before accepting traffic
    try {
        const result = await pool.query('SELECT NOW() AS now');
        console.log(`✅ PostgreSQL connected: ${result.rows[0].now}`);
    } catch (err) {
        console.error('❌ Failed to connect to PostgreSQL:', err.message);
        console.error('   Ensure your DATABASE_URL is correct and PostgreSQL is running.');
        process.exit(1);
    }

    // Start the background call scheduler (fires pending calls every minute)
    startScheduler();

    const server = app.listen(PORT, () => {
        console.log(`\n🚀 MailIQ API Server running`);
        console.log(`   → Environment : ${env.NODE_ENV}`);
        console.log(`   → Port        : ${PORT}`);
        console.log(`   → CORS Origin : ${env.FRONTEND_URL}`);
        console.log(`   → Health check: http://localhost:${PORT}/api/health\n`);
    });

    // Handle port-in-use error gracefully
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`\n❌ Port ${PORT} is already in use.`);
            console.error(`   Stop any other running backend first:\n`);
            console.error(`   Windows: Get-NetTCPConnection -LocalPort ${PORT} | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\n`);
            process.exit(1);
        } else {
            console.error('Server error:', err);
            process.exit(1);
        }
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
        console.log('\nSIGTERM received — shutting down gracefully');
        server.close(() => { pool.end(); process.exit(0); });
    });
};

startServer();
