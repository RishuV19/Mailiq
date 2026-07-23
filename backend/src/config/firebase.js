// src/config/firebase.js
// Initializes Firebase Admin SDK for verifying phone auth tokens on the backend.

import admin from 'firebase-admin';
import env from './env.js';

let serviceAccount;
try {
    serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
} catch {
    console.error('❌ FIREBASE_SERVICE_ACCOUNT is not valid JSON. Please check your .env file.');
    process.exit(1);
}

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

export default admin;
