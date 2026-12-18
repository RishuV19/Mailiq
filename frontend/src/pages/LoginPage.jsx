// src/pages/LoginPage.jsx
// Editorial product landing page + integrated two-mode Firebase phone auth flow.

import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldCheck, Phone, Key, ArrowRight, Loader2, RefreshCw,
    Mail, PhoneCall, Clock, Filter, Radar, CheckCircle2,
    AlertTriangle, Sparkles, Lock, ChevronRight, ArrowLeft
} from 'lucide-react';
import { useAuth, STEPS } from '../context/AuthContext.jsx';

const COUNTRY_CODES = [
    { code: '+91', label: 'IN +91' },
    { code: '+1', label: 'US +1' },
    { code: '+44', label: 'UK +44' },
    { code: '+61', label: 'AU +61' },
];

const DEMO_SAMPLES = [
    {
        id: 'hackmit',
        tag: 'Urgent Deadline',
        sender: 'team@hackmit.org',
        subject: 'Final Project Submission Deadline — Tonight 11:59 PM EST',
        preFilter: 'Passed (Direct personal/transactional mail)',
        verdict: {
            is_real_deadline: true,
            action_required: 'Submit GitHub repo & 2-min demo on Devpost before 11:59 PM EST.',
            deadline_datetime: 'Tonight · 11:59 PM EST',
            trigger_call: true,
        },
        callAction: 'Twilio Voice Call scheduled 3h before cutoff (8:59 PM EST)',
        tone: 'rose',
    },
    {
        id: 'newsletter',
        tag: 'Bulk Filtered',
        sender: 'digest@productweekly.io',
        subject: '14 Design Systems You Need to See Before Friday',
        preFilter: 'Dropped at header gate (List-Unsubscribe detected)',
        verdict: {
            is_real_deadline: false,
            action_required: null,
            deadline_datetime: null,
            trigger_call: false,
        },
        callAction: 'Skipped — zero LLM tokens spent, zero call triggered',
        tone: 'emerald',
    },
    {
        id: 'aws',
        tag: 'Immediate Alert',
        sender: 'activate@aws.amazon.com',
        subject: 'Action Required: Verify Startup Credits within 2 hours',
        preFilter: 'Passed (Verified transactional sender)',
        verdict: {
            is_real_deadline: true,
            action_required: 'Complete organization verification to retain $5,000 AWS credits.',
            deadline_datetime: 'In 2 hours',
            trigger_call: true,
        },
        callAction: 'Deadline < 3h away — Twilio places immediate voice alert',
        tone: 'indigo',
    },
];

const PIPELINE_STEPS = [
    {
        num: '01',
        icon: Filter,
        title: 'Header Security Pre-Filter',
        desc: 'Drops marketing newsletters and bulk lists (List-Unsubscribe, Precedence: bulk) before any prompt hits the model.',
    },
    {
        num: '02',
        icon: Sparkles,
        title: 'Gemini 2.5 Flash Verdict',
        desc: 'Extracts strict JSON: whether a mandatory action exists, the exact ISO deadline, and concise reasoning.',
    },
    {
        num: '03',
        icon: PhoneCall,
        title: 'Scheduled Voice Escalation',
        desc: 'Queues a Twilio voice call 3 hours prior to cutoff — or calls immediately if under 3 hours — capped at 2/sender/24h.',
    },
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

    // Form state
    const [countryCode, setCountryCode] = useState('+91');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState('');
    const [activeSampleId, setActiveSampleId] = useState('hackmit');

    const activeSample = DEMO_SAMPLES.find((s) => s.id === activeSampleId) || DEMO_SAMPLES[0];

    // Redirect authenticated users straight to dashboard
    useEffect(() => {
        if (user) {
            const from = location.state?.from?.pathname || '/dashboard';
            navigate(from, { replace: true });
        }
    }, [user, navigate, location]);

    // Mount invisible Firebase reCAPTCHA once on page mount
    useEffect(() => {
        try {
            initRecaptcha('recaptcha-container');
        } catch {
            // Ignore if already initialized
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
            setError(err.response?.data?.error || err.message || 'Unable to check phone number.');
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

    const stepIndex =
        step === STEPS.PHONE ? 0 :
        step === STEPS.OTP ? 1 :
        2;

    return (
        <div
            className="min-h-screen bg-[#fafafb] text-slate-900 relative selection:bg-indigo-100 selection:text-indigo-950"
            style={{
                backgroundImage:
                    'linear-gradient(to right, rgba(15,23,42,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.03) 1px, transparent 1px)',
                backgroundSize: '48px 48px',
            }}
        >
            {/* Invisible Firebase reCAPTCHA container */}
            <div id="recaptcha-container" className="hidden" />

            {/* ── Top Navigation ── */}
            <header className="sticky top-0 z-40 bg-[#fafafb]/85 backdrop-blur-md border-b border-slate-200/80">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 flex items-center justify-center shadow-sm">
                            <Mail className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-lg font-bold tracking-tight text-slate-950">MailIQ</span>
                        <span className="hidden sm:inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                            Gemini 2.5 + Twilio
                        </span>
                    </div>

                    <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
                        <a href="#pipeline" className="hidden md:inline hover:text-slate-950 transition-colors">
                            Pipeline
                        </a>
                        <a href="#features" className="hidden md:inline hover:text-slate-950 transition-colors">
                            Capabilities
                        </a>
                        <a
                            href="https://github.com/RishuV19/Mailiq"
                            target="_blank"
                            rel="noreferrer"
                            className="hidden sm:inline hover:text-slate-950 transition-colors"
                        >
                            GitHub
                        </a>
                        <a
                            href="#auth-card"
                            className="px-3.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                        >
                            Sign in
                        </a>
                    </nav>
                </div>
            </header>

            {/* ── Main Hero: Split Story + Auth Workbench ── */}
            <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-14 lg:pb-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">

                    {/* Left Column: Value Proposition + Interactive Triage Inspector */}
                    <div className="lg:col-span-7 space-y-8">
                        <div className="space-y-4">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs">
                                <PhoneCall className="w-3.5 h-3.5 text-indigo-600" />
                                Built for deadlines you cannot afford to sleep through
                            </div>

                            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] text-slate-950 leading-[1.06]">
                                Your inbox reads fast.
                                <br />
                                <span className="text-indigo-600">Your phone calls faster.</span>
                            </h1>

                            <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                                MailIQ connects to Gmail via OAuth2, filters out promotional noise, isolates real mandatory deadlines with Gemini, and rings your phone 3 hours before cutoff.
                            </p>
                        </div>

                        {/* Interactive Triage Preview Card */}
                        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_12px_36px_rgba(15,23,42,0.06)] overflow-hidden">
                            {/* Sample selector tabs */}
                            <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Live Triage Simulator
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {DEMO_SAMPLES.map((sample) => {
                                        const active = sample.id === activeSample.id;
                                        return (
                                            <button
                                                key={sample.id}
                                                type="button"
                                                onClick={() => setActiveSampleId(sample.id)}
                                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                                                    active
                                                        ? 'bg-slate-950 text-white shadow-xs'
                                                        : 'text-slate-600 hover:bg-slate-200/60'
                                                }`}
                                            >
                                                {sample.tag}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Sample Body + Output */}
                            <div className="p-5 space-y-4">
                                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                                    <div className="min-w-0">
                                        <p className="text-xs font-mono text-slate-500 truncate">From: {activeSample.sender}</p>
                                        <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">{activeSample.subject}</p>
                                    </div>
                                    <span
                                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                            activeSample.tone === 'rose'
                                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                : activeSample.tone === 'emerald'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                        }`}
                                    >
                                        {activeSample.verdict.trigger_call ? (
                                            <AlertTriangle className="w-3 h-3" />
                                        ) : (
                                            <CheckCircle2 className="w-3 h-3" />
                                        )}
                                        {activeSample.tag}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                                        <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mb-1">
                                            1. Pre-Filter Gate
                                        </p>
                                        <p className="font-medium text-slate-800">{activeSample.preFilter}</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                                        <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mb-1">
                                            2. Voice Escalation
                                        </p>
                                        <p className="font-medium text-slate-800">{activeSample.callAction}</p>
                                    </div>
                                </div>

                                <div className="rounded-xl bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] leading-relaxed overflow-x-auto">
                                    <div className="text-slate-400 mb-1">// Structured Gemini Output</div>
                                    <div>
                                        {'{ '}
                                        <span className="text-indigo-300">"is_real_deadline"</span>:{' '}
                                        <span className={activeSample.verdict.is_real_deadline ? 'text-rose-400' : 'text-emerald-400'}>
                                            {String(activeSample.verdict.is_real_deadline)}
                                        </span>
                                        {', '}
                                        <span className="text-indigo-300">"trigger_call"</span>:{' '}
                                        <span className={activeSample.verdict.trigger_call ? 'text-amber-300' : 'text-slate-400'}>
                                            {String(activeSample.verdict.trigger_call)}
                                        </span>
                                        {activeSample.verdict.deadline_datetime && (
                                            <>
                                                {', '}
                                                <span className="text-indigo-300">"deadline"</span>:{' '}
                                                <span className="text-emerald-300">"{activeSample.verdict.deadline_datetime}"</span>
                                            </>
                                        )}
                                        {' }'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Compact Trust Row */}
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-slate-700" />
                                Read-only Gmail OAuth2
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-slate-700" />
                                HttpOnly JWT Cookies
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-slate-700" />
                                2 calls / sender / 24h circuit breaker
                            </span>
                        </div>
                    </div>

                    {/* Right Column: Authentication Card */}
                    <div id="auth-card" className="lg:col-span-5 lg:sticky lg:top-24">
                        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_20px_50px_rgba(15,23,42,0.08)] p-6 sm:p-8">
                            {/* Step Progress Header */}
                            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                                        {step === STEPS.PHONE && 'Step 1 of 2 · Identify'}
                                        {step === STEPS.OTP && 'Step 2 of 3 · Verify OTP'}
                                        {step === STEPS.PASSWORD_SET && 'Step 3 of 3 · Create Password'}
                                        {step === STEPS.PASSWORD_LOGIN && 'Step 2 of 2 · Sign In'}
                                    </p>
                                    <h2 className="text-xl font-bold text-slate-950 mt-0.5">
                                        {step === STEPS.PHONE && 'Access your MailIQ inbox'}
                                        {step === STEPS.OTP && 'Enter 6-digit SMS code'}
                                        {step === STEPS.PASSWORD_SET && 'Set your account password'}
                                        {step === STEPS.PASSWORD_LOGIN && 'Welcome back'}
                                    </h2>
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
                                            Use the mobile number where MailIQ should place urgent deadline voice alerts.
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
                                                        className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {error && (
                                            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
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

                                        <p className="text-[11px] text-slate-400 text-center pt-1">
                                            New numbers verify via Firebase SMS OTP · Returning users sign in with password
                                        </p>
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
                                                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-2xl font-bold tracking-[0.45em] text-slate-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                                autoFocus
                                            />
                                        </div>

                                        {error && (
                                            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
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
                                                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                                                    autoFocus
                                                />
                                            </div>
                                        </div>

                                        {error && (
                                            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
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
                        </div>
                    </div>
                </div>
            </main>

            {/* ── 3-Stage Pipeline Section ── */}
            <section id="pipeline" className="border-t border-slate-200/80 bg-white py-14">
                <div className="max-w-6xl mx-auto px-5 sm:px-8">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">How MailIQ Works</p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                            Deterministic filtering before AI. Hard guardrails after.
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {PIPELINE_STEPS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.num}
                                    className="rounded-2xl border border-slate-200/90 bg-[#fafafb] p-6 flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-5">
                                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shadow-2xs">
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <span className="font-mono text-xs font-bold text-slate-400">{item.num}</span>
                                        </div>
                                        <h3 className="text-base font-bold text-slate-950 mb-2">{item.title}</h3>
                                        <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ── Capabilities Strip ── */}
            <section id="features" className="border-t border-slate-200/80 bg-[#fafafb] py-14">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full mb-4">
                            <Radar className="w-3.5 h-3.5" /> Opportunity Radar
                        </div>
                        <h3 className="text-lg font-bold text-slate-950 mb-2">Track Hackathons, Internships &amp; Grants</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Subscribe to Hackathons &amp; Sprints, Internships, Scholarships, and Open Source tracks. MailIQ surfaces matching threads sorted by verified deadline urgency.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full mb-4">
                            <Mail className="w-3.5 h-3.5" /> Sender Pockets &amp; Custom Folders
                        </div>
                        <h3 className="text-lg font-bold text-slate-950 mb-2">Zero-clutter inbox organization</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Threads automatically collapse into sender pockets while custom keyword rules route high-signal messages into smart sidebar folders backed by PostgreSQL.
                        </p>
                    </div>
                </div>
            </section>

            {/* ── Footer ── */}
            <footer className="border-t border-slate-200/80 bg-white py-6">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-2 font-medium text-slate-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        MailIQ · Secured by Firebase Phone Auth &amp; Google OAuth2
                    </div>
                    <div className="flex items-center gap-5">
                        <a href="https://github.com/RishuV19/Mailiq" target="_blank" rel="noreferrer" className="hover:text-slate-900">
                            GitHub
                        </a>
                        <a href="/api/health" target="_blank" rel="noreferrer" className="hover:text-slate-900">
                            API Status
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
