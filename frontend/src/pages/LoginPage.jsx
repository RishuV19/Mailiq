// src/pages/LoginPage.jsx
// Dedicated two-mode authentication page at "/login".
// Fixes reCAPTCHA container visibility (no display:none) and integrates cleanly with AuthContext.

import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldCheck, Phone, Key, ArrowRight, Loader2, RefreshCw,
    Mail, ArrowLeft, ChevronRight, Lock
} from 'lucide-react';
import { useAuth, STEPS } from '../context/AuthContext.jsx';

const COUNTRY_CODES = [
    { code: '+91', label: 'IN +91' },
    { code: '+1', label: 'US +1' },
    { code: '+44', label: 'UK +44' },
    { code: '+61', label: 'AU +61' },
];

export default function LoginPage() {
    const {
        user,
        step,
        phone,
        initRecaptcha,
        checkPhone,
        verifyOtp,
        registerWithPassword,
        loginWithPassword,
        resendOtp,
        goBack,
    } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const [countryCode, setCountryCode] = useState('+91');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (user) {
            const from = location.state?.from?.pathname || '/dashboard';
            navigate(from, { replace: true });
        }
    }, [user, navigate, location]);

    useEffect(() => {
        try {
            initRecaptcha('recaptcha-container');
        } catch {
            // Ignore if already mounted
        }
    }, [initRecaptcha]);

    const handlePhoneSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (phoneNumber.length < 7) {
            setError('Enter a valid mobile number (at least 7 digits).');
            return;
        }
        setLoading(true);
        try {
            initRecaptcha('recaptcha-container');
            await checkPhone(`${countryCode}${phoneNumber}`);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Unable to verify phone number.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        if (otp.length !== 6) {
            setError('Enter the 6-digit verification code.');
            return;
        }
        setLoading(true);
        try {
            await verifyOtp(otp);
        } catch (err) {
            setError(err.message || 'Invalid verification code.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setError('');
        setResending(true);
        try {
            await resendOtp();
        } catch (err) {
            setError(err.message || 'Could not resend OTP right now.');
        } finally {
            setResending(false);
        }
    };

    const handleSetupPassword = async (e) => {
        e.preventDefault();
        setError('');
        if (password.length < 8) {
            setError('Password must be at least 8 characters.');
            return;
        }
        setLoading(true);
        try {
            await registerWithPassword(password);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Failed to create account.');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await loginWithPassword(password);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Incorrect password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResetToPhone = () => {
        setError('');
        setOtp('');
        setPassword('');
        goBack();
    };

    const stepIndex = step === STEPS.PHONE ? 0 : step === STEPS.OTP ? 1 : 2;

    return (
        <div
            className="min-h-screen bg-[#fafafb] text-slate-900 flex flex-col"
            style={{
                backgroundImage:
                    'linear-gradient(to right, rgba(15,23,42,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.03) 1px, transparent 1px)',
                backgroundSize: '48px 48px',
            }}
        >
            {/* Top Bar */}
            <header className="h-16 px-5 sm:px-8 max-w-6xl w-full mx-auto flex items-center justify-between">
                <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950 transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                    Back to MailIQ
                </Link>
                <Link to="/" className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-slate-950 flex items-center justify-center">
                        <Mail className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="text-base font-bold text-slate-950">MailIQ</span>
                </Link>
            </header>

            {/* Centered Auth Card */}
            <main className="flex-1 flex items-center justify-center px-4 py-10">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_20px_50px_rgba(15,23,42,0.08)] p-7 sm:p-9">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                                    {step === STEPS.PHONE && 'Step 1 of 2 · Identify'}
                                    {step === STEPS.OTP && 'Step 2 of 3 · Verify OTP'}
                                    {step === STEPS.PASSWORD_SET && 'Step 3 of 3 · Create Password'}
                                    {step === STEPS.PASSWORD_LOGIN && 'Step 2 of 2 · Sign In'}
                                </p>
                                <h1 className="text-xl font-bold text-slate-950 mt-0.5">
                                    {step === STEPS.PHONE && 'Sign in to MailIQ'}
                                    {step === STEPS.OTP && 'Enter 6-digit SMS code'}
                                    {step === STEPS.PASSWORD_SET && 'Set your password'}
                                    {step === STEPS.PASSWORD_LOGIN && 'Welcome back'}
                                </h1>
                            </div>
                            <div className="flex items-center gap-1.5">
                                {[0, 1, 2].map((idx) => (
                                    <span
                                        key={idx}
                                        className={`h-1.5 rounded-full transition-all duration-300 ${
                                            stepIndex >= idx ? 'w-5 bg-indigo-600' : 'w-2 bg-slate-200'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>

                        <AnimatePresence mode="wait">
                            {step === STEPS.PHONE && (
                                <motion.form
                                    key="phone-form"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.2 }}
                                    onSubmit={handlePhoneSubmit}
                                    className="space-y-5"
                                >
                                    <p className="text-sm text-slate-600 leading-relaxed">
                                        Enter the mobile number where MailIQ should place urgent deadline voice alerts.
                                    </p>

                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                            Mobile Number
                                        </label>
                                        <div className="flex gap-2.5">
                                            <select
                                                value={countryCode}
                                                onChange={(e) => setCountryCode(e.target.value)}
                                                className="w-28 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                            >
                                                {COUNTRY_CODES.map((c) => (
                                                    <option key={c.code} value={c.code}>
                                                        {c.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="relative flex-1">
                                                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                                <input
                                                    type="tel"
                                                    required
                                                    value={phoneNumber}
                                                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                                                    placeholder="9876543210"
                                                    autoFocus
                                                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {error && (
                                        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-relaxed">
                                            {error}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-semibold text-sm py-3 px-4 transition-colors disabled:opacity-50"
                                    >
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Continue'}
                                        {!loading && <ArrowRight className="w-4 h-4" />}
                                    </button>
                                </motion.form>
                            )}

                            {step === STEPS.OTP && (
                                <motion.form
                                    key="otp-form"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.2 }}
                                    onSubmit={handleVerifyOtp}
                                    className="space-y-5"
                                >
                                    <p className="text-sm text-slate-600">
                                        We sent a 6-digit verification code to <span className="font-semibold text-slate-900">{phone}</span>.
                                    </p>

                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                            6-Digit OTP
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            required
                                            maxLength={6}
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                            placeholder="••••••"
                                            autoFocus
                                            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-2xl font-bold tracking-[0.45em] text-slate-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                        />
                                    </div>

                                    {error && (
                                        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-relaxed">
                                            {error}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-3 px-4 transition-colors disabled:opacity-50"
                                    >
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify Code'}
                                    </button>

                                    <div className="flex items-center justify-between text-xs pt-1">
                                        <button
                                            type="button"
                                            onClick={handleResetToPhone}
                                            className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-900"
                                        >
                                            <ArrowLeft className="w-3.5 h-3.5" /> Change number
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleResend}
                                            disabled={resending}
                                            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                                        >
                                            <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                                            Resend code
                                        </button>
                                    </div>
                                </motion.form>
                            )}

                            {(step === STEPS.PASSWORD_SET || step === STEPS.PASSWORD_LOGIN) && (
                                <motion.form
                                    key="password-form"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.2 }}
                                    onSubmit={step === STEPS.PASSWORD_SET ? handleSetupPassword : handlePasswordLogin}
                                    className="space-y-5"
                                >
                                    <p className="text-sm text-slate-600">
                                        {step === STEPS.PASSWORD_SET ? (
                                            <>Phone verified for <span className="font-semibold text-slate-900">{phone}</span>. Choose a password (min 8 characters).</>
                                        ) : (
                                            <>Signing in as <span className="font-semibold text-slate-900">{phone}</span>.</>
                                        )}
                                    </p>

                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                            Password
                                        </label>
                                        <div className="relative">
                                            <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="password"
                                                required
                                                minLength={step === STEPS.PASSWORD_SET ? 8 : 1}
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                placeholder="••••••••"
                                                autoFocus
                                                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                            />
                                        </div>
                                    </div>

                                    {error && (
                                        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-relaxed">
                                            {error}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-3 px-4 transition-colors disabled:opacity-50"
                                    >
                                        {loading ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : step === STEPS.PASSWORD_SET ? (
                                            'Create Account & Open Inbox'
                                        ) : (
                                            'Sign In to Dashboard'
                                        )}
                                        {!loading && <ChevronRight className="w-4 h-4" />}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleResetToPhone}
                                        className="w-full inline-flex items-center justify-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 pt-1"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5" /> Use a different phone number
                                    </button>
                                </motion.form>
                            )}
                        </AnimatePresence>

                        {/* Visible (non-display:none) reCAPTCHA mount point required by Firebase */}
                        <div id="recaptcha-container" className="mt-4 flex justify-center" />
                    </div>

                    <p className="mt-5 text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        Secured by Firebase Phone Auth &amp; HttpOnly JWT Cookies
                    </p>
                </div>
            </main>
        </div>
    );
}
