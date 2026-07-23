// src/pages/LoginPage.jsx
// Four-step phone auth flow: Input -> CAPTCHA -> OTP -> Password (if registered) or Setup.

import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Phone, Key, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../config/axios.js';

const COUNTRY_CODES = [
    { code: '+1', country: 'US/CA' },
    { code: '+44', country: 'UK' },
    { code: '+91', country: 'IN' },
    { code: '+61', country: 'AU' },
];

// Aesthetic ambient background component
function AmbientBackground() {
    return (
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-slate-50">
            {/* Top right blob */}
            <div className="bg-orb bg-brand-300 w-[600px] h-[600px] -top-[200px] -right-[200px] animate-blob" />
            {/* Bottom left blob */}
            <div className="bg-orb bg-blue-300 w-[500px] h-[500px] -bottom-[100px] -left-[100px] animate-blob-reverse" />
            {/* Center soft blob */}
            <div className="bg-orb bg-purple-200 w-[800px] h-[800px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse-soft opacity-30" />
            
            {/* Glass overlay to frost the blobs */}
            <div className="absolute inset-0 bg-white/40 backdrop-blur-[100px]" />
        </div>
    );
}

export default function LoginPage() {
    const { user, requestOtp, verifyOtp, loginWithPassword, registerUser } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Steps: 'PHONE' -> 'CAPTCHA' -> 'OTP' -> 'PASSWORD' | 'SETUP'
    const [step, setStep] = useState('PHONE');

    // Form states
    const [countryCode, setCountryCode] = useState('+91');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const recaptchaContainerRef = useRef(null);

    // Redirect if already logged in
    useEffect(() => {
        if (user) {
            const from = location.state?.from?.pathname || '/dashboard';
            navigate(from, { replace: true });
        }
    }, [user, navigate, location]);

    const handlePhoneSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (phoneNumber.length < 5) {
            setError('Please enter a valid phone number.');
            return;
        }

        setLoading(true);
        const fullPhone = `${countryCode}${phoneNumber}`;

        try {
            // Check if user exists in PG DB
            const { data } = await api.post('/auth/check-user', { phone: fullPhone });
            if (data.exists) {
                // Bypass Firebase OTP if user is fully registered
                setStep('PASSWORD');
            } else {
                setStep('CAPTCHA');
            }
        } catch (err) {
            setError('Failed to check user status. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSendOtp = async () => {
        setError('');
        setLoading(true);
        const fullPhone = `${countryCode}${phoneNumber}`;
        try {
            await requestOtp(fullPhone, recaptchaContainerRef.current);
            setStep('OTP');
        } catch (err) {
            setError(err.message || 'Failed to send OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await verifyOtp(otp);
            // After successful OTP, user must set up a password
            setStep('SETUP');
        } catch (err) {
            setError(err.message || 'Invalid OTP.');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const fullPhone = `${countryCode}${phoneNumber}`;
        try {
            await loginWithPassword(fullPhone, password);
            navigate('/dashboard');
        } catch (err) {
            setError('Invalid password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleSetupPassword = async (e) => {
        e.preventDefault();
        setError('');
        if (password.length < 6) {
            setError('Password must be at least 6 characters.');
            return;
        }
        setLoading(true);
        try {
            await registerUser(password);
            navigate('/dashboard');
        } catch (err) {
            setError('Failed to register. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Shared motion variants for the cards
    const cardVariants = {
        hidden: { opacity: 0, scale: 0.95, y: 10 },
        visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
        exit: { opacity: 0, scale: 0.95, y: -10, transition: { duration: 0.2 } },
    };

    return (
        <div className="min-h-screen relative flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <AmbientBackground />

            <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="flex justify-center"
                >
                    <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-brand-600 to-blue-500 shadow-xl shadow-brand-500/30 flex items-center justify-center transform hover:scale-105 transition-transform duration-300">
                        <ShieldCheck className="w-8 h-8 text-white" />
                    </div>
                </motion.div>
                <motion.h2
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="mt-6 text-center text-3xl font-extrabold tracking-tight text-slate-900"
                >
                    MailIQ
                </motion.h2>
                <motion.p
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="mt-2 text-center text-sm text-slate-500 font-medium"
                >
                    AI-powered email triage
                </motion.p>
            </div>

            <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
                <div className="flex justify-center gap-2 mb-6">
                    {/* Step Indicators */}
                    {['PHONE', 'CAPTCHA', 'OTP', 'PASSWORD'].map((s, i) => (
                        <div
                            key={s}
                            className={`h-1.5 rounded-full transition-all duration-500 ${
                                ['PHONE', 'CAPTCHA', 'OTP', 'PASSWORD', 'SETUP'].indexOf(step) >= i
                                    ? 'w-10 bg-brand-500 shadow-[0_0_8px_rgba(139,92,246,0.6)]'
                                    : 'w-4 bg-slate-300'
                            }`}
                        />
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {step === 'PHONE' && (
                        <motion.div key="PHONE" variants={cardVariants} initial="hidden" animate="visible" exit="exit" className="card p-8 sm:p-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-brand-100 rounded-xl text-brand-600">
                                    <Phone className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Welcome</h3>
                                    <p className="text-sm text-slate-500">Enter your mobile number</p>
                                </div>
                            </div>

                            <form onSubmit={handlePhoneSubmit} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Phone Number</label>
                                    <div className="flex gap-3">
                                        <select
                                            value={countryCode}
                                            onChange={(e) => setCountryCode(e.target.value)}
                                            className="input-field w-28 appearance-none cursor-pointer"
                                        >
                                            {COUNTRY_CODES.map((c) => (
                                                <option key={c.code} value={c.code}>
                                                    {c.code} {c.country}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="tel"
                                            required
                                            value={phoneNumber}
                                            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                                            className="input-field flex-1"
                                            placeholder="1234567890"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                {error && <p className="text-sm font-medium text-rose-500 bg-rose-50 p-3 rounded-xl border border-rose-100">{error}</p>}

                                <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Continue'}
                                    {!loading && <ArrowRight className="w-4 h-4 ml-1" />}
                                </button>
                            </form>
                        </motion.div>
                    )}

                    {step === 'CAPTCHA' && (
                        <motion.div key="CAPTCHA" variants={cardVariants} initial="hidden" animate="visible" exit="exit" className="card p-8 sm:p-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-blue-100 rounded-xl text-blue-600">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Security Check</h3>
                                    <p className="text-sm text-slate-500">Verify you are human</p>
                                </div>
                            </div>

                            <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60 min-h-[100px] flex items-center justify-center mb-6 overflow-hidden">
                                <div ref={recaptchaContainerRef} id="recaptcha-container"></div>
                            </div>

                            {error && <p className="text-sm font-medium text-rose-500 bg-rose-50 p-3 rounded-xl border border-rose-100 mb-6">{error}</p>}

                            <button onClick={handleSendOtp} disabled={loading} className="btn-primary w-full py-3.5 text-base">
                                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send Code'}
                            </button>
                            <button
                                onClick={() => setStep('PHONE')}
                                className="mt-4 w-full text-center text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
                            >
                                ← Back
                            </button>
                        </motion.div>
                    )}

                    {step === 'OTP' && (
                        <motion.div key="OTP" variants={cardVariants} initial="hidden" animate="visible" exit="exit" className="card p-8 sm:p-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-brand-100 rounded-xl text-brand-600">
                                    <RefreshCw className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Verification</h3>
                                    <p className="text-sm text-slate-500">Code sent to {countryCode} {phoneNumber}</p>
                                </div>
                            </div>

                            <form onSubmit={handleVerifyOtp} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">6-digit Code</label>
                                    <input
                                        type="text"
                                        required
                                        maxLength={6}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        className="input-field text-center text-2xl tracking-[0.5em] font-bold"
                                        placeholder="••••••"
                                        autoFocus
                                    />
                                </div>

                                {error && <p className="text-sm font-medium text-rose-500 bg-rose-50 p-3 rounded-xl border border-rose-100">{error}</p>}

                                <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify Code'}
                                </button>
                            </form>
                            <button
                                onClick={() => setStep('PHONE')}
                                className="mt-6 w-full text-center text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
                            >
                                ← Use a different number
                            </button>
                        </motion.div>
                    )}

                    {(step === 'PASSWORD' || step === 'SETUP') && (
                        <motion.div key="PASSWORD" variants={cardVariants} initial="hidden" animate="visible" exit="exit" className="card p-8 sm:p-10">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2.5 bg-indigo-100 rounded-xl text-indigo-600">
                                    <Key className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">
                                        {step === 'SETUP' ? 'Create Password' : 'Welcome back'}
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        {step === 'SETUP' ? 'Secure your account' : 'Enter your password to sign in'}
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={step === 'SETUP' ? handleSetupPassword : handlePasswordLogin} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="input-field"
                                        placeholder="Enter your password"
                                        autoFocus
                                    />
                                </div>

                                {error && <p className="text-sm font-medium text-rose-500 bg-rose-50 p-3 rounded-xl border border-rose-100">{error}</p>}

                                <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
                                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : step === 'SETUP' ? 'Create Account' : 'Sign In'}
                                </button>
                            </form>
                            <button
                                onClick={() => {
                                    setStep('PHONE');
                                    setPassword('');
                                }}
                                className="mt-6 w-full text-center text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
                            >
                                ← Use a different number
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            
            <p className="mt-12 text-center text-xs text-slate-400 font-medium z-10 relative">
                Secured by Firebase Phone Auth & reCAPTCHA
            </p>
        </div>
    );
}
