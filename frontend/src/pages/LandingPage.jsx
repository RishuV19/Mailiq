// src/pages/LandingPage.jsx
// High-contrast editorial SaaS landing page for MailIQ at "/".

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail, PhoneCall, ArrowRight, ShieldCheck, Sparkles, Filter,
    Radar, Clock, CheckCircle2, Lock, FolderOpen, Terminal,
    ChevronRight, Zap, Database, PhoneIncoming, XCircle, Volume2,
    Layers, Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const HERO_SCENARIOS = [
    {
        id: 'urgent',
        label: 'Urgent Deadline',
        sender: 'MIT HackMIT <team@hackmit.org>',
        subject: 'Final Submission Deadline — Tonight 11:59 PM EST',
        badge: 'Calling in 3h window',
        badgeTone: 'rose',
        ringing: true,
        twiml: '"Check mail, you have reached your deadline. Final Submission Deadline."',
        meta: 'Scheduled 8:59 PM EST · Twilio Voice',
    },
    {
        id: 'bulk',
        label: 'Newsletter Dropped',
        sender: 'Product Digest <news@weekly.io>',
        subject: '50% off before our Friday deadline!',
        badge: 'Blocked Pre-AI',
        badgeTone: 'emerald',
        ringing: false,
        twiml: 'Dropped at header gate (List-Unsubscribe detected). Zero LLM cost.',
        meta: '0ms AI latency · No call triggered',
    },
];

const SHOWCASE_TABS = [
    {
        id: 'triage',
        label: '01 · AI Deadline Triage',
        title: 'Three-panel inbox with persisted Gemini verdicts',
        desc: 'Emails are grouped by sender pockets, filtered into Smart Folders, and annotated with extracted deadlines, required actions, and Twilio call status.',
        image: '/images/ss-dashboard.png',
        alt: 'MailIQ three-panel dashboard showing AI deadline analysis and call confirmation',
    },
    {
        id: 'radar',
        label: '02 · Opportunity Radar',
        title: 'Auto-surface Hackathons, Internships & Grants',
        desc: 'Subscribe to builder tracks and let MailIQ rank matching inbox opportunities by verified deadline urgency before applications close.',
        image: '/images/ss-radar.png',
        alt: 'MailIQ Opportunity Radar showing Hackathons, Internships, and live matches',
    },
];

const SIMULATOR_EMAILS = [
    {
        id: 'hackmit',
        senderName: 'MIT HackMIT Team',
        time: '12m ago',
        tag: 'Scheduled Call',
        tone: 'rose',
        subject: 'URGENT: Final Project Submission Deadline Today 11:59 PM EST',
        snippet: 'Submit your GitHub repo, live URL, and 2-minute Devpost demo video before 11:59 PM EST.',
        body: 'This is a mandatory reminder that your final project submission deadline is tonight at 11:59 PM EST. Teams without a confirmed Devpost link before the portal locks will not be judged.',
        preFilter: { passed: true, note: 'No List-Unsubscribe or Precedence: bulk headers detected.' },
        gemini: {
            is_real_deadline: true,
            action_required: 'Submit GitHub repo, live URL, and 2-min demo on Devpost.',
            deadline_datetime: '2026-12-18T23:59:00-05:00',
            reasoning: 'Hard submission cutoff with mandatory deliverable and disqualification consequence.',
            trigger_call: true,
        },
        callPlan: {
            mode: 'Scheduled · 3h prior',
            fireAt: '8:59 PM EST',
            twiml: 'check mail, you have reached your deadline. URGENT Final Project Submission.',
            breaker: '1 / 2 calls used (24h)',
        },
    },
    {
        id: 'aws',
        senderName: 'AWS Activate',
        time: '1h ago',
        tag: 'Immediate Call',
        tone: 'indigo',
        subject: 'Action Required: Verify Startup Credits within 2 hours',
        snippet: 'Complete organization verification within 2 hours to retain $5,000 in AWS Activate credits.',
        body: 'Your organization verification expires in 2 hours. Please confirm your billing entity in the AWS Activate portal to keep your $5,000 credit grant active.',
        preFilter: { passed: true, note: 'Verified transactional message containing deadline signal.' },
        gemini: {
            is_real_deadline: true,
            action_required: 'Confirm organization verification in AWS Activate portal.',
            deadline_datetime: 'In 2 hours',
            reasoning: 'Time-critical financial grant verification under the 3-hour threshold.',
            trigger_call: true,
        },
        callPlan: {
            mode: 'Immediate Call',
            fireAt: 'Fires now (< 3h left)',
            twiml: 'check mail, you have reached your deadline. Action Required Verify Startup Credits.',
            breaker: '1 / 2 calls used (24h)',
        },
    },
    {
        id: 'digest',
        senderName: 'Frontend Weekly',
        time: '3h ago',
        tag: 'Dropped Pre-AI',
        tone: 'emerald',
        subject: 'Issue #412: React Compiler benchmarks & deadline-free weekends',
        snippet: 'Top engineering reads from this week, curated for frontend developers.',
        body: 'Welcome to Frontend Weekly #412! Read our latest benchmarks and community links. Click unsubscribe at the bottom to update preferences.',
        preFilter: { passed: false, note: 'Dropped at security gate: List-Unsubscribe header present.' },
        gemini: {
            is_real_deadline: false,
            action_required: null,
            deadline_datetime: null,
            reasoning: 'Skipped before Gemini inference — bulk/newsletter mail.',
            trigger_call: false,
        },
        callPlan: {
            mode: 'No Call Triggered',
            fireAt: '—',
            twiml: 'Zero tokens spent · zero interruption.',
            breaker: '0 / 2 calls used',
        },
    },
];

function Waveform({ active }) {
    const heights = [10, 22, 16, 28, 14, 24, 12, 20, 15];
    return (
        <div className="flex items-center gap-1 h-7">
            {heights.map((h, i) => (
                <motion.span
                    key={i}
                    className={`w-1 rounded-full ${active ? 'bg-indigo-400' : 'bg-emerald-500/50'}`}
                    animate={
                        active
                            ? { height: [Math.max(6, h * 0.4), h, Math.max(6, h * 0.5)] }
                            : { height: 6 }
                    }
                    transition={
                        active
                            ? { duration: 0.9, repeat: Infinity, repeatType: 'reverse', delay: i * 0.08 }
                            : { duration: 0.3 }
                    }
                />
            ))}
        </div>
    );
}

export default function LandingPage() {
    const { user } = useAuth();
    const [heroId, setHeroId] = useState('urgent');
    const [showcaseId, setShowcaseId] = useState('triage');
    const [simId, setSimId] = useState('hackmit');

    const heroScenario = HERO_SCENARIOS.find((s) => s.id === heroId) || HERO_SCENARIOS[0];
    const showcase = SHOWCASE_TABS.find((t) => t.id === showcaseId) || SHOWCASE_TABS[0];
    const sim = SIMULATOR_EMAILS.find((e) => e.id === simId) || SIMULATOR_EMAILS[0];

    return (
        <div className="min-h-screen bg-[#fafafb] text-slate-900 selection:bg-indigo-500/20 selection:text-indigo-950">
            {/* ══════════════════════════════════════════════════════════════════
                DARK OBSIDIAN HEADER + HERO
               ══════════════════════════════════════════════════════════════════ */}
            <div className="bg-[#09090b] text-white relative overflow-hidden border-b border-white/10">
                {/* Subtle precision grid + focused radial spotlight */}
                <div
                    className="absolute inset-0 pointer-events-none opacity-40"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
                        backgroundSize: '56px 56px',
                        maskImage: 'radial-gradient(ellipse 80% 70% at 50% 20%, #000 40%, transparent 100%)',
                    }}
                />
                <div
                    className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full pointer-events-none opacity-25 blur-[120px]"
                    style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)' }}
                />

                {/* Top Navigation */}
                <header className="relative z-30 border-b border-white/10 bg-[#09090b]/70 backdrop-blur-md">
                    <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
                        <Link to="/" className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                                <Mail className="w-4 h-4 text-white" />
                            </div>
                            <span className="text-lg font-bold tracking-tight text-white">MailIQ</span>
                        </Link>

                        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
                            <a href="#product" className="hover:text-white transition-colors">Product</a>
                            <a href="#simulator" className="hover:text-white transition-colors">Simulator</a>
                            <a href="#security" className="hover:text-white transition-colors">Guardrails</a>
                            <a
                                href="https://github.com/RishuV19/Mailiq"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-white transition-colors"
                            >
                                GitHub
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            {user ? (
                                <Link
                                    to="/dashboard"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-semibold transition-colors"
                                >
                                    Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-lg shadow-indigo-600/25"
                                    >
                                        Get Started <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Split Hero */}
                <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        {/* Left Copy */}
                        <div className="lg:col-span-7 space-y-6">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/15 text-xs font-medium text-zinc-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Gmail OAuth2 · Gemini 2.5 Flash · Twilio Voice
                            </div>

                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.035em] leading-[1.03] text-white">
                                Your inbox reads fast.
                                <br />
                                <span className="text-indigo-400">Your phone calls faster.</span>
                            </h1>

                            <p className="text-base sm:text-lg text-zinc-400 max-w-xl leading-relaxed">
                                Push notifications are easy to miss at 2 AM. MailIQ scans your Gmail for mandatory submission, assessment, and grant deadlines — and rings your phone 3 hours before cutoff.
                            </p>

                            <div className="flex flex-wrap items-center gap-3.5 pt-1">
                                <Link
                                    to={user ? '/dashboard' : '/login'}
                                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-sm font-bold transition-all shadow-xl"
                                >
                                    {user ? 'Open Dashboard' : 'Connect Your Inbox'}
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                                <a
                                    href="#simulator"
                                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/15 text-sm font-semibold transition-colors"
                                >
                                    Trace Live Pipeline
                                </a>
                            </div>

                            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 max-w-lg text-xs">
                                <div>
                                    <p className="font-bold text-white text-sm">3 Hours</p>
                                    <p className="text-zinc-500 mt-0.5">Advance call window</p>
                                </div>
                                <div>
                                    <p className="font-bold text-white text-sm">2 / 24h</p>
                                    <p className="text-zinc-500 mt-0.5">Sender call cap</p>
                                </div>
                                <div>
                                    <p className="font-bold text-white text-sm">Read-Only</p>
                                    <p className="text-zinc-500 mt-0.5">Gmail OAuth scope</p>
                                </div>
                            </div>
                        </div>

                        {/* Right Live Call & Triage Card */}
                        <div className="lg:col-span-5">
                            <div className="rounded-3xl bg-zinc-900/90 border border-white/15 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl space-y-4">
                                {/* Scenario Switcher */}
                                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                                    <span className="text-[11px] font-mono text-zinc-400">LIVE ESCALATION PREVIEW</span>
                                    <div className="flex gap-1 bg-black/40 p-1 rounded-lg border border-white/10">
                                        {HERO_SCENARIOS.map((s) => (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => setHeroId(s.id)}
                                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                                                    heroId === s.id
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'text-zinc-400 hover:text-white'
                                                }`}
                                            >
                                                {s.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Email Snippet */}
                                <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-mono text-zinc-400 truncate">{heroScenario.sender}</span>
                                        <span
                                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                                heroScenario.badgeTone === 'rose'
                                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                            }`}
                                        >
                                            {heroScenario.badge}
                                        </span>
                                    </div>
                                    <p className="text-sm font-semibold text-white">{heroScenario.subject}</p>
                                </div>

                                {/* Voice Call Card */}
                                <div
                                    className={`rounded-2xl p-4 border transition-all ${
                                        heroScenario.ringing
                                            ? 'bg-gradient-to-br from-indigo-950/90 to-zinc-950 border-indigo-500/40'
                                            : 'bg-zinc-950/70 border-white/10'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                                    heroScenario.ringing ? 'bg-indigo-600 text-white' : 'bg-emerald-500/15 text-emerald-400'
                                                }`}
                                            >
                                                {heroScenario.ringing ? (
                                                    <PhoneIncoming className="w-5 h-5" />
                                                ) : (
                                                    <ShieldCheck className="w-5 h-5" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-white">
                                                    {heroScenario.ringing ? 'MailIQ Urgent Voice Call' : 'Blocked Before AI'}
                                                </p>
                                                <p className="text-[11px] text-zinc-400">{heroScenario.meta}</p>
                                            </div>
                                        </div>
                                        <Waveform active={heroScenario.ringing} />
                                    </div>

                                    <div className="rounded-xl bg-black/50 border border-white/10 p-3 flex items-start gap-2.5 text-xs text-zinc-300 font-mono leading-relaxed">
                                        <Volume2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                                        <span>{heroScenario.twiml}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* ══════════════════════════════════════════════════════════════════
                REAL PRODUCT SHOWCASE (TABBED ACTUAL APP SCREENSHOTS)
               ══════════════════════════════════════════════════════════════════ */}
            <section id="product" className="max-w-6xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">Inside MailIQ</p>
                        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
                            Built for speed, clarity, and zero false alarms
                        </h2>
                    </div>

                    <div className="inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-300/60 self-start">
                        {SHOWCASE_TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setShowcaseId(tab.id)}
                                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                                    showcaseId === tab.id
                                        ? 'bg-white text-slate-950 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-950'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)] overflow-hidden">
                    <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                            <span className="ml-2 text-xs font-semibold text-slate-800">{showcase.title}</span>
                        </div>
                        <p className="text-xs text-slate-500 hidden lg:block">{showcase.desc}</p>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={showcase.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="bg-slate-100"
                        >
                            <img
                                src={showcase.image}
                                alt={showcase.alt}
                                className="w-full h-auto block object-cover"
                            />
                        </motion.div>
                    </AnimatePresence>
                </div>
            </section>

            {/* ══════════════════════════════════════════════════════════════════
                INTERACTIVE 3-PANE TRIAGE INSPECTOR
               ══════════════════════════════════════════════════════════════════ */}
            <section id="simulator" className="border-t border-slate-200/80 bg-white py-16 lg:py-20">
                <div className="max-w-6xl mx-auto px-5 sm:px-8">
                    <div className="max-w-2xl mb-8">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">Interactive Simulator</p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                            Trace an email from inbox to phone call
                        </h2>
                        <p className="text-sm sm:text-base text-slate-600 mt-2">
                            Select any sample message below to inspect the security pre-filter, Gemini JSON verdict, and Twilio call policy.
                        </p>
                    </div>

                    <div className="rounded-3xl border border-slate-200/90 bg-[#fafafb] shadow-[0_18px_50px_rgba(15,23,42,0.06)] overflow-hidden">
                        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
                            {/* Inbox List */}
                            <div className="lg:col-span-4 p-4 space-y-2.5">
                                <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                    1. Sample Gmail Inbox
                                </p>
                                {SIMULATOR_EMAILS.map((item) => {
                                    const isSel = item.id === sim.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setSimId(item.id)}
                                            className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                                                isSel
                                                    ? 'bg-white border-indigo-400 shadow-sm ring-1 ring-indigo-500/15'
                                                    : 'bg-white/60 border-slate-200/70 hover:bg-white'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                <span className="text-xs font-bold text-slate-900 truncate">{item.senderName}</span>
                                                <span className="text-[11px] text-slate-400 shrink-0">{item.time}</span>
                                            </div>
                                            <p className="text-xs font-semibold text-slate-800 line-clamp-1">{item.subject}</p>
                                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">{item.snippet}</p>
                                            <div className="mt-2.5">
                                                <span
                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                                        item.tone === 'rose'
                                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                            : item.tone === 'indigo'
                                                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    }`}
                                                >
                                                    {item.tag}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Gemini Output */}
                            <div className="lg:col-span-5 p-5 bg-white space-y-4">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                    2. Security Gate &amp; Gemini Verdict
                                </p>

                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="font-bold text-slate-700">Header Pre-Filter</span>
                                        <span className={`font-bold ${sim.preFilter.passed ? 'text-indigo-600' : 'text-emerald-600'}`}>
                                            {sim.preFilter.passed ? 'PASSED → AI' : 'DROPPED (SAFE)'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-600">{sim.preFilter.note}</p>
                                </div>

                                <div>
                                    <p className="text-xs font-bold text-slate-900 mb-1">{sim.subject}</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{sim.body}</p>
                                </div>

                                <div className="rounded-xl bg-slate-950 text-slate-100 p-4 font-mono text-[11px] leading-relaxed overflow-x-auto">
                                    <div className="text-slate-400 mb-1.5 flex items-center gap-1.5">
                                        <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                                        POST /api/triage/process
                                    </div>
                                    <pre className="whitespace-pre-wrap break-words text-[11px]">
{JSON.stringify(sim.gemini, null, 2)}
                                    </pre>
                                </div>
                            </div>

                            {/* Call Policy */}
                            <div className="lg:col-span-3 p-5 flex flex-col justify-between space-y-5">
                                <div className="space-y-4">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                        3. Voice Alert &amp; Guardrails
                                    </p>

                                    <div
                                        className={`rounded-2xl p-4 border ${
                                            sim.gemini.trigger_call
                                                ? 'bg-slate-950 text-white border-slate-800 shadow-lg'
                                                : 'bg-white text-slate-800 border-slate-200'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5 mb-3">
                                            <div
                                                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                                    sim.gemini.trigger_call
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'bg-emerald-100 text-emerald-700'
                                                }`}
                                            >
                                                {sim.gemini.trigger_call ? (
                                                    <PhoneIncoming className="w-4 h-4" />
                                                ) : (
                                                    <CheckCircle2 className="w-4 h-4" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold">{sim.callPlan.mode}</p>
                                                <p className={`text-[11px] ${sim.gemini.trigger_call ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    {sim.callPlan.fireAt}
                                                </p>
                                            </div>
                                        </div>

                                        <div
                                            className={`rounded-xl p-3 text-[11px] font-mono leading-relaxed ${
                                                sim.gemini.trigger_call ? 'bg-white/10 text-indigo-100' : 'bg-slate-50 text-slate-600'
                                            }`}
                                        >
                                            "{sim.callPlan.twiml}"
                                        </div>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                                        <p className="font-bold text-slate-800 flex items-center gap-1.5">
                                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                            Circuit Breaker
                                        </p>
                                        <p className="text-slate-500 text-[11px]">{sim.callPlan.breaker}</p>
                                    </div>
                                </div>

                                <Link
                                    to={user ? '/dashboard' : '/login'}
                                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                                >
                                    Try with Your Inbox <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════════════════════════════════
                COMPARISON + SECURITY BENTO
               ══════════════════════════════════════════════════════════════════ */}
            <section id="security" className="border-t border-slate-200/80 bg-[#fafafb] py-16 lg:py-20">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
                    {/* Contrast Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Without MailIQ</p>
                            <h3 className="text-lg font-bold text-slate-900 mb-4">Critical deadlines buried under noise</h3>
                            <ul className="space-y-3 text-sm text-slate-600">
                                <li className="flex items-start gap-2.5"><XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />Important cutoff emails look identical to promo blasts</li>
                                <li className="flex items-start gap-2.5"><XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />Silent phone notifications missed during classes, focus blocks, or sleep</li>
                                <li className="flex items-start gap-2.5"><XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />Manually scrolling threads from Hackathons, recruiters, and grants</li>
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6">
                            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-3">With MailIQ</p>
                            <h3 className="text-lg font-bold text-slate-950 mb-4">Deterministic filtering + timed voice alerts</h3>
                            <ul className="space-y-3 text-sm text-slate-700">
                                <li className="flex items-start gap-2.5"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />Drops bulk &amp; unsubscribe mail before spending AI tokens</li>
                                <li className="flex items-start gap-2.5"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />Schedules Twilio calls 3h before cutoff (or immediately if urgent)</li>
                                <li className="flex items-start gap-2.5"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />Opportunity Radar &amp; Smart Folders keep high-value threads surfaced</li>
                            </ul>
                        </div>
                    </div>

                    {/* 6 Guardrail / Engineering Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[
                            { icon: Filter, color: 'text-indigo-600', title: 'Header Security Gate', desc: 'Drops List-Unsubscribe and Precedence: bulk/list/junk emails to prevent newsletter false positives and prompt injection.' },
                            { icon: Zap, color: 'text-amber-600', title: '24h Sender Circuit Breaker', desc: 'Caps outbound calls at 2 per sender every 24 hours and deduplicates every triaged Gmail message ID.' },
                            { icon: Lock, color: 'text-slate-800', title: 'Read-Only Gmail OAuth2', desc: 'Requests only gmail.readonly + userinfo.email scopes and stores JWT sessions in HttpOnly cookies.' },
                            { icon: Clock, color: 'text-rose-600', title: '3-Hour Escalation Scheduler', desc: 'Persists future deadlines in scheduled_calls and triggers calls exactly when deadlines enter the 3-hour window.' },
                            { icon: FolderOpen, color: 'text-emerald-600', title: 'Sender Pockets & Folders', desc: 'Collapses noisy threads by sender and routes custom keyword matches into dedicated sidebar folders.' },
                            { icon: Database, color: 'text-sky-600', title: 'Neon PostgreSQL + Zod', desc: 'Parameterized SQL queries across 6 tables with strict Zod startup environment validation.' },
                        ].map((card) => {
                            const Icon = card.icon;
                            return (
                                <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                                    <Icon className={`w-5 h-5 ${card.color} mb-3`} />
                                    <h3 className="text-sm font-bold text-slate-950 mb-1.5">{card.title}</h3>
                                    <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════════════════════════════════
                BOTTOM CONVERSION CTA + FOOTER
               ══════════════════════════════════════════════════════════════════ */}
            <section className="bg-[#09090b] text-white py-16 border-t border-white/10">
                <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                        Put an AI voice guard on your inbox.
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-xl mx-auto">
                        Verify your phone number, authorize read-only Gmail access, and never miss a real deadline again.
                    </p>
                    <div className="mt-7 flex flex-wrap justify-center gap-3">
                        <Link
                            to={user ? '/dashboard' : '/login'}
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors shadow-lg shadow-indigo-600/25"
                        >
                            {user ? 'Open Dashboard' : 'Get Started Free'} <ArrowRight className="w-4 h-4" />
                        </Link>
                        <a
                            href="https://github.com/RishuV19/Mailiq"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/15 text-sm font-semibold transition-colors"
                        >
                            View Source on GitHub
                        </a>
                    </div>
                </div>
            </section>

            <footer className="bg-[#09090b] border-t border-white/10 py-6 text-xs text-zinc-500">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-zinc-300 font-medium">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        MailIQ · Smart Email Triage &amp; Deadline Voice Alerts
                    </div>
                    <div className="flex items-center gap-6">
                        <Link to="/login" className="hover:text-white transition-colors">Sign in</Link>
                        <a href="https://github.com/RishuV19/Mailiq" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">GitHub</a>
                        <a href="/api/health" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">API Health</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
