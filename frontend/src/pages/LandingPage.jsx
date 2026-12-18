// src/pages/LandingPage.jsx
// Dedicated editorial SaaS landing page for MailIQ at "/".

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail, PhoneCall, ArrowRight, ShieldCheck, Sparkles, Filter,
    Radar, Clock, CheckCircle2, AlertTriangle, Lock, FolderOpen,
    Terminal, ChevronRight, Zap, Database, PhoneIncoming
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const SIMULATOR_EMAILS = [
    {
        id: 'hackmit',
        senderName: 'MIT HackMIT Team',
        senderEmail: 'team@hackmit.org',
        time: '12m ago',
        tag: 'Scheduled Call',
        tone: 'rose',
        subject: 'URGENT: Final Project Submission Deadline Today 11:59 PM EST',
        snippet: 'Submit your GitHub repo, live URL, and 2-minute Devpost demo video before 11:59 PM EST.',
        body: 'This is a mandatory reminder that your final project submission deadline is tonight at 11:59 PM EST. Teams without a confirmed Devpost link before the portal locks will not be judged.',
        preFilter: {
            passed: true,
            note: 'No List-Unsubscribe or Precedence: bulk headers detected.',
        },
        gemini: {
            is_real_deadline: true,
            action_required: 'Submit GitHub repo, live URL, and 2-min demo on Devpost.',
            deadline_datetime: '2026-12-18T23:59:00-05:00',
            reasoning: 'Hard submission cutoff with mandatory deliverable and disqualification consequence.',
            trigger_call: true,
        },
        callPlan: {
            mode: 'Scheduled · 3h before cutoff',
            fireAt: '8:59 PM EST',
            twiml: 'check mail, you have reached your deadline. URGENT Final Project Submission Deadline.',
            breaker: '1 / 2 calls used for team@hackmit.org (24h window)',
        },
    },
    {
        id: 'aws',
        senderName: 'AWS Activate',
        senderEmail: 'activate@aws.amazon.com',
        time: '1h ago',
        tag: 'Immediate Call',
        tone: 'indigo',
        subject: 'Action Required: Verify Startup Credits within 2 hours',
        snippet: 'Complete organization verification within 2 hours to retain $5,000 in AWS Activate credits.',
        body: 'Your organization verification expires in 2 hours. Please confirm your billing entity in the AWS Activate portal to keep your $5,000 credit grant active.',
        preFilter: {
            passed: true,
            note: 'Verified transactional message containing "deadline" / cutoff signal.',
        },
        gemini: {
            is_real_deadline: true,
            action_required: 'Confirm organization verification in AWS Activate portal.',
            deadline_datetime: 'In 2 hours',
            reasoning: 'Time-critical financial grant verification under the 3-hour escalation threshold.',
            trigger_call: true,
        },
        callPlan: {
            mode: 'Immediate Voice Escalation',
            fireAt: 'Fires immediately (< 3h remaining)',
            twiml: 'check mail, you have reached your deadline. Action Required Verify Startup Credits.',
            breaker: '1 / 2 calls used for activate@aws.amazon.com (24h window)',
        },
    },
    {
        id: 'digest',
        senderName: 'Frontend Weekly',
        senderEmail: 'digest@frontendweekly.dev',
        time: '3h ago',
        tag: 'Dropped Pre-AI',
        tone: 'emerald',
        subject: 'Issue #412: React Compiler benchmarks & deadline-free weekends',
        snippet: 'Top engineering reads from this week, curated for frontend developers.',
        body: 'Welcome to Frontend Weekly #412! Read our latest benchmarks and community links. Click unsubscribe at the bottom to update preferences.',
        preFilter: {
            passed: false,
            note: 'Dropped at security gate: List-Unsubscribe header present.',
        },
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

const PIPELINE = [
    {
        step: '01',
        icon: Filter,
        title: 'Header Security Pre-Filter',
        body: 'Inspects List-Unsubscribe and Precedence headers first, dropping newsletters and prompt-injection marketing mail before AI inference runs.',
    },
    {
        step: '02',
        icon: Sparkles,
        title: 'Gemini 2.5 Flash Triage',
        body: 'Extracts strict JSON: is_real_deadline, action_required, ISO 8601 deadline_datetime, and concise reasoning — rejecting conversational noise.',
    },
    {
        step: '03',
        icon: PhoneCall,
        title: 'Twilio Voice Escalation',
        body: 'Deadlines > 3h away are persisted to PostgreSQL and called 3h before cutoff. Deadlines ≤ 3h trigger an immediate Twilio voice call.',
    },
];

export default function LandingPage() {
    const { user } = useAuth();
    const [selectedId, setSelectedId] = useState('hackmit');
    const active = SIMULATOR_EMAILS.find((e) => e.id === selectedId) || SIMULATOR_EMAILS[0];

    return (
        <div
            className="min-h-screen bg-[#fafafb] text-slate-900 selection:bg-indigo-100 selection:text-indigo-950"
            style={{
                backgroundImage:
                    'linear-gradient(to right, rgba(15,23,42,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.03) 1px, transparent 1px)',
                backgroundSize: '48px 48px',
            }}
        >
            {/* ── Top Bar ── */}
            <header className="sticky top-0 z-50 bg-[#fafafb]/85 backdrop-blur-md border-b border-slate-200/80">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 flex items-center justify-center shadow-sm">
                            <Mail className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-lg font-bold tracking-tight text-slate-950">MailIQ</span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
                        <a href="#simulator" className="hover:text-slate-950 transition-colors">Simulator</a>
                        <a href="#pipeline" className="hover:text-slate-950 transition-colors">Pipeline</a>
                        <a href="#capabilities" className="hover:text-slate-950 transition-colors">Capabilities</a>
                        <a
                            href="https://github.com/RishuV19/Mailiq"
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-slate-950 transition-colors"
                        >
                            GitHub
                        </a>
                    </nav>

                    <div className="flex items-center gap-2.5">
                        {user ? (
                            <Link
                                to="/dashboard"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                            >
                                Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-200/60 transition-colors"
                                >
                                    Sign in
                                </Link>
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold transition-colors shadow-sm"
                                >
                                    Get Started <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* ── Hero Section ── */}
            <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-12 sm:pt-20 sm:pb-16 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="max-w-3xl mx-auto"
                >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs mb-6">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Gmail OAuth2 · Gemini 2.5 Flash · Twilio Voice Alerts
                    </div>

                    <h1 className="text-4xl sm:text-6xl font-extrabold tracking-[-0.035em] text-slate-950 leading-[1.04]">
                        Your inbox reads fast.
                        <br />
                        <span className="text-indigo-600">Your phone calls faster.</span>
                    </h1>

                    <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
                        MailIQ watches your Gmail inbox for real mandatory deadlines, filters out promotional noise before AI runs, and places an automated Twilio voice call 3 hours before cutoff.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                        <Link
                            to={user ? '/dashboard' : '/login'}
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold transition-all shadow-md"
                        >
                            {user ? 'Go to Dashboard' : 'Start Free with Phone Auth'}
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                        <a
                            href="#simulator"
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm font-semibold transition-colors"
                        >
                            Try Live Triage Simulator
                        </a>
                    </div>
                </motion.div>
            </section>

            {/* ── Interactive Product Workbench ── */}
            <section id="simulator" className="max-w-6xl mx-auto px-5 sm:px-8 pb-20">
                <div className="rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.07)] overflow-hidden">
                    {/* Window Chrome */}
                    <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                            <span className="ml-2 text-xs font-mono text-slate-500">mailiq — interactive triage inspector</span>
                        </div>
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 rounded-full">
                            Click an email below to trace the pipeline
                        </span>
                    </div>

                    {/* 3-Pane Simulator */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
                        {/* Pane 1: Inbox Messages */}
                        <div className="lg:col-span-4 p-4 space-y-2.5 bg-slate-50/40">
                            <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                1. Sample Gmail Inbox
                            </p>
                            {SIMULATOR_EMAILS.map((item) => {
                                const isSel = item.id === active.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setSelectedId(item.id)}
                                        className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                                            isSel
                                                ? 'bg-white border-indigo-300 shadow-sm ring-1 ring-indigo-500/10'
                                                : 'bg-white/60 border-slate-200/70 hover:bg-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <span className="text-xs font-bold text-slate-900 truncate">{item.senderName}</span>
                                            <span className="text-[11px] text-slate-400 shrink-0">{item.time}</span>
                                        </div>
                                        <p className="text-xs font-semibold text-slate-800 line-clamp-1">{item.subject}</p>
                                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">{item.snippet}</p>
                                        <div className="mt-2.5">
                                            <span
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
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

                        {/* Pane 2: Gemini Triage JSON */}
                        <div className="lg:col-span-5 p-5 space-y-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                2. Security Gate &amp; Gemini Verdict
                            </p>

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={active.id}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.18 }}
                                    className="space-y-4"
                                >
                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                                        <div className="flex items-center justify-between text-xs mb-1">
                                            <span className="font-bold text-slate-700">Header Pre-Filter</span>
                                            <span
                                                className={`font-bold ${
                                                    active.preFilter.passed ? 'text-indigo-600' : 'text-emerald-600'
                                                }`}
                                            >
                                                {active.preFilter.passed ? 'PASSED → AI' : 'DROPPED (SAFE)'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600">{active.preFilter.note}</p>
                                    </div>

                                    <div>
                                        <p className="text-xs font-bold text-slate-900 mb-1">{active.subject}</p>
                                        <p className="text-xs text-slate-600 leading-relaxed">{active.body}</p>
                                    </div>

                                    <div className="rounded-xl bg-slate-950 text-slate-100 p-4 font-mono text-[11px] leading-relaxed overflow-x-auto">
                                        <div className="text-slate-400 mb-1.5 flex items-center gap-1.5">
                                            <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                                            POST /api/triage/process
                                        </div>
                                        <pre className="whitespace-pre-wrap break-words text-[11px]">
{JSON.stringify(active.gemini, null, 2)}
                                        </pre>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        {/* Pane 3: Twilio Escalation Card */}
                        <div className="lg:col-span-3 p-5 flex flex-col justify-between bg-slate-50/40 space-y-5">
                            <div className="space-y-4">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                    3. Voice Alert &amp; Guardrails
                                </p>

                                <div
                                    className={`rounded-2xl p-4 border ${
                                        active.gemini.trigger_call
                                            ? 'bg-slate-950 text-white border-slate-800 shadow-lg'
                                            : 'bg-white text-slate-800 border-slate-200'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5 mb-3">
                                        <div
                                            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                                active.gemini.trigger_call
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-emerald-100 text-emerald-700'
                                            }`}
                                        >
                                            {active.gemini.trigger_call ? (
                                                <PhoneIncoming className="w-4 h-4" />
                                            ) : (
                                                <CheckCircle2 className="w-4 h-4" />
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold">{active.callPlan.mode}</p>
                                            <p
                                                className={`text-[11px] ${
                                                    active.gemini.trigger_call ? 'text-slate-400' : 'text-slate-500'
                                                }`}
                                            >
                                                {active.callPlan.fireAt}
                                            </p>
                                        </div>
                                    </div>

                                    <div
                                        className={`rounded-xl p-3 text-[11px] font-mono leading-relaxed ${
                                            active.gemini.trigger_call
                                                ? 'bg-white/10 text-indigo-100'
                                                : 'bg-slate-50 text-slate-600'
                                        }`}
                                    >
                                        "{active.callPlan.twiml}"
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                        Circuit Breaker
                                    </p>
                                    <p className="text-slate-500 text-[11px]">{active.callPlan.breaker}</p>
                                </div>
                            </div>

                            <Link
                                to={user ? '/dashboard' : '/login'}
                                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                            >
                                Connect Your Gmail <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Pipeline Architecture ── */}
            <section id="pipeline" className="border-t border-slate-200/80 bg-white py-16">
                <div className="max-w-6xl mx-auto px-5 sm:px-8">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">How It Works</p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                            Deterministic filtering before AI. Hard guardrails after.
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {PIPELINE.map((p) => {
                            const Icon = p.icon;
                            return (
                                <div key={p.step} className="rounded-2xl border border-slate-200/90 bg-[#fafafb] p-6">
                                    <div className="flex items-center justify-between mb-5">
                                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600">
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <span className="font-mono text-xs font-bold text-slate-400">{p.step}</span>
                                    </div>
                                    <h3 className="text-base font-bold text-slate-950 mb-2">{p.title}</h3>
                                    <p className="text-sm text-slate-600 leading-relaxed">{p.body}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ── Capabilities Bento Grid ── */}
            <section id="capabilities" className="border-t border-slate-200/80 bg-[#fafafb] py-16">
                <div className="max-w-6xl mx-auto px-5 sm:px-8">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">Capabilities</p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                            Built for builders, students, and high-stakes inboxes
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <Radar className="w-5 h-5 text-emerald-600 mb-4" />
                            <h3 className="text-base font-bold text-slate-950 mb-1.5">Opportunity Radar</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Automatically surfaces Hackathons, Internships, Scholarships, and Open Source opportunities ranked by deadline urgency.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <FolderOpen className="w-5 h-5 text-indigo-600 mb-4" />
                            <h3 className="text-base font-bold text-slate-950 mb-1.5">Sender Pockets &amp; Smart Folders</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Groups threads by sender and applies PostgreSQL-persisted keyword rules to route important mail into custom folders.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <Clock className="w-5 h-5 text-rose-600 mb-4" />
                            <h3 className="text-base font-bold text-slate-950 mb-1.5">3-Hour Window Scheduler</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Future deadlines stay queued until 3 hours prior to cutoff; imminent deadlines trigger an instant Twilio call.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <Lock className="w-5 h-5 text-slate-800 mb-4" />
                            <h3 className="text-base font-bold text-slate-950 mb-1.5">Read-Only OAuth2 &amp; HttpOnly JWT</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Requests only <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">gmail.readonly</code> scope and stores session JWTs in <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">HttpOnly</code> cookies.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <Zap className="w-5 h-5 text-amber-600 mb-4" />
                            <h3 className="text-base font-bold text-slate-950 mb-1.5">Sender Spam Circuit Breaker</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Caps outbound Twilio calls at 2 per sender every 24 hours and deduplicates every triaged <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">gmail_message_id</code>.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <Database className="w-5 h-5 text-sky-600 mb-4" />
                            <h3 className="text-base font-bold text-slate-950 mb-1.5">Persistent Neon PostgreSQL</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Parameterized SQL queries across users, OAuth tokens, triage verdicts, call logs, and scheduled calls.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Bottom CTA ── */}
            <section className="border-t border-slate-200/80 bg-white py-14">
                <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                        Stop checking email out of anxiety.
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
                        Verify your phone number once, connect Gmail in one click, and let MailIQ call you when a real deadline approaches.
                    </p>
                    <div className="mt-7">
                        <Link
                            to={user ? '/dashboard' : '/login'}
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors shadow-sm"
                        >
                            {user ? 'Open Dashboard' : 'Launch MailIQ'} <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* ── Footer ── */}
            <footer className="border-t border-slate-200/80 bg-[#fafafb] py-6">
                <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-2 font-medium text-slate-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        MailIQ · Smart Email Triage &amp; Deadline Voice Alerts
                    </div>
                    <div className="flex items-center gap-5">
                        <Link to="/login" className="hover:text-slate-900">Sign in</Link>
                        <a href="https://github.com/RishuV19/Mailiq" target="_blank" rel="noreferrer" className="hover:text-slate-900">
                            GitHub
                        </a>
                        <a href="/api/health" target="_blank" rel="noreferrer" className="hover:text-slate-900">
                            API Health
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
