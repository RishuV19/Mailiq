// src/context/AuthContext.jsx
// Two-mode auth flow:
//   • New users:      phone → check → OTP → set password → cookie
//   • Returning users: phone → check → password → cookie

import { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
    RecaptchaVerifier,
    signInWithPhoneNumber,
    signOut,
} from 'firebase/auth';
import { auth } from '../config/firebase.js';
import api from '../config/axios.js';

const AuthContext = createContext(null);

// Auth steps:
// 'phone'    → enter phone number
// 'otp'      → enter OTP (new users only)
// 'password-set'   → set password for first time (new users)
// 'password-login' → enter existing password (returning users)
export const STEPS = {
    PHONE: 'phone',
    OTP: 'otp',
    PASSWORD_SET: 'password-set',
    PASSWORD_LOGIN: 'password-login',
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState(STEPS.PHONE);
    const [phone, setPhone] = useState(''); // full E.164 phone number
    const recaptchaRef = useRef(null);
    const confirmationRef = useRef(null);
    const firebaseIdTokenRef = useRef(null); // stored after OTP confirm, used for register

    // Check for existing session on mount and warm backend + Neon DB in parallel
    useEffect(() => {
        api.get('/health').catch(() => {});
        const checkSession = async () => {
            try {
                const { data } = await api.get('/auth/me');
                setUser(data.user);
            } catch {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };
        checkSession();
    }, []);

    /** Initialize invisible reCAPTCHA on a DOM element. */
    const initRecaptcha = (containerId) => {
        const el = document.getElementById(containerId);
        if (!el) return;
        if (recaptchaRef.current) return;
        recaptchaRef.current = new RecaptchaVerifier(auth, containerId, {
            size: 'invisible',
            callback: () => { },
            'expired-callback': () => {
                try { recaptchaRef.current?.clear(); } catch {}
                recaptchaRef.current = null;
            },
        });
    };

    const mapFirebaseError = (err) => {
        const code = err?.code || '';
        if (code === 'auth/unauthorized-domain') {
            return `Domain "${window.location.hostname}" is not authorized in Firebase Auth settings. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
        }
        if (code === 'auth/billing-not-enabled') {
            return 'Firebase SMS OTP requires Blaze billing or a Firebase test phone number configured in Firebase Console.';
        }
        if (code === 'auth/too-many-requests') {
            return 'Too many OTP attempts. Please wait a few minutes and try again.';
        }
        if (code === 'auth/invalid-phone-number') {
            return 'Invalid phone number format. Please include your country code.';
        }
        return err?.response?.data?.error || err?.message || 'Authentication failed. Please try again.';
    };

    /**
     * Step 1: Check if phone exists → route to OTP (new) or password login (returning).
     * @param {string} fullPhone - E.164 e.g. +919876543210
     */
    const checkPhone = async (fullPhone) => {
        const { data } = await api.post('/auth/check-user', { phone: fullPhone });
        setPhone(fullPhone);
        if (data.exists) {
            setStep(STEPS.PASSWORD_LOGIN); // returning user
        } else {
            // New user — send OTP with timeout guard so UI never hangs
            if (!recaptchaRef.current) initRecaptcha('recaptcha-container');
            if (!recaptchaRef.current) throw new Error('reCAPTCHA container not ready. Please refresh and try again.');
            try {
                const otpPromise = signInWithPhoneNumber(auth, fullPhone, recaptchaRef.current);
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Verification timed out (reCAPTCHA or network blocked). Please retry.')), 90000)
                );
                const confirmation = await Promise.race([otpPromise, timeoutPromise]);
                confirmationRef.current = confirmation;
                setStep(STEPS.OTP);
            } catch (err) {
                try { recaptchaRef.current?.clear(); } catch {}
                recaptchaRef.current = null;
                throw new Error(mapFirebaseError(err));
            }
        }
    };

    /**
     * Step 2a (new users): Verify OTP entered by user.
     * Stores the Firebase ID token for use in the next step (password set).
     * @param {string} otp - 6-digit OTP
     */
    const verifyOtp = async (otp) => {
        if (!confirmationRef.current) throw new Error('No OTP in progress.');
        const result = await confirmationRef.current.confirm(otp);
        // Store the ID token — needs to be sent with the password in the next step
        firebaseIdTokenRef.current = await result.user.getIdToken();
        setStep(STEPS.PASSWORD_SET);
    };

    /**
     * Step 3a (new users): Set password + complete registration.
     * Sends Firebase ID token + password to backend.
     * @param {string} password
     */
    const registerWithPassword = async (password) => {
        if (!firebaseIdTokenRef.current) throw new Error('No Firebase token. Please verify OTP first.');
        const { data } = await api.post('/auth/register', {
            idToken: firebaseIdTokenRef.current,
            password,
        });
        setUser(data.user);
        firebaseIdTokenRef.current = null;
        setStep(STEPS.PHONE);
    };

    /**
     * Step 2b (returning users): Login with phone + password.
     * No OTP needed.
     * @param {string} password
     */
    const loginWithPassword = async (password) => {
        const { data } = await api.post('/auth/login', { phone, password });
        setUser(data.user);
        setStep(STEPS.PHONE);
    };

    /**
     * Re-send OTP (called from OTP step UI).
     */
    const resendOtp = async () => {
        if (!recaptchaRef.current) throw new Error('reCAPTCHA not initialized.');
        const confirmation = await signInWithPhoneNumber(auth, phone, recaptchaRef.current);
        confirmationRef.current = confirmation;
    };

    /** Log out: clear backend cookie + Firebase session. */
    const logout = async () => {
        try {
            await api.post('/auth/logout');
            await signOut(auth);
        } finally {
            setUser(null);
            setPhone('');
            recaptchaRef.current = null;
            firebaseIdTokenRef.current = null;
            setStep(STEPS.PHONE);
        }
    };

    return (
        <AuthContext.Provider value={{
            user, loading, step, phone,
            initRecaptcha,
            checkPhone,
            verifyOtp,
            registerWithPassword,
            loginWithPassword,
            resendOtp,
            logout,
            goBack: () => setStep(STEPS.PHONE),
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};
