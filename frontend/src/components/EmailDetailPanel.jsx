// src/components/EmailDetailPanel.jsx
// Right panel – shows the full email body + AI triage for the selected email.

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, Sparkles, Loader2, AlertTriangle, CheckCircle, Clock,
    PhoneCall, Phone, RotateCcw, Check, User, Calendar, AtSign
} from 'lucide-react';
import api from '../config/axios.js';
import { formatDate } from './EmailCard.jsx';

// ── HTML renderer in sandboxed iframe ─────────────────────────────────────
function HtmlFrame({ html }) {
    const ref = useRef(null);
    const [height, setHeight] = useState(400);

    const wrapped = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px; line-height: 1.65; color: #334155;
    margin: 0; padding: 16px 20px;
    background: transparent; word-break: break-word;
  }
  img { max-width: 100% !important; height: auto !important; border-radius: 4px; }
  a { color: #6366f1; }
  table { max-width: 100% !important; border-collapse: collapse; }
  td, th { padding: 4px 8px; }
  pre { white-space: pre-wrap; font-family: inherit; }
  h1,h2,h3 { color: #1e293b; }
</style></head><body>${html}</body></html>`;

    useEffect(() => {
        const iframe = ref.current;
        if (!iframe) return;
        const blob = new Blob([wrapped], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        iframe.src = url;
        const onLoad = () => {
            try {
                const h = iframe.contentDocument?.body?.scrollHeight;
                if (h) setHeight(Math.min(h + 32, 600));
            } catch {}
            URL.revokeObjectURL(url);
        };
        iframe.addEventListener('load', onLoad);
        return () => iframe.removeEventListener('load', onLoad);
    }, [html]);

    return (
        <iframe
            ref={ref}
            sandbox="allow-same-origin"
            title="Email body"
            className="w-full rounded-2xl border border-white/60"
            style={{ height, display: 'block', background: 'rgba(255,255,255,0.5)' }}
        />
    );
}

// Detect HTML
const isHtml = str => str && /<[a-z][\s\S]*>/i.test(str);

// Strip HTML to plain text
const stripHtml = html => {
    if (!html) return '';
    return html
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
        .replace(/\n{3,}/g, '\n\n').trim();
};

// Triage status badge
function TriageBadge({ status }) {
    const cfg = {
        called:   { icon: <PhoneCall className="w-3.5 h-3.5" />, label: 'Called',   cls: 'bg-violet-100 text-violet-700 border-violet-200' },
        deadline: { icon: <AlertTriangle className="w-3.5 h-3.5" />, label: 'Deadline', cls: 'bg-rose-100 text-rose-700 border-rose-200' },
        safe:     { icon: <CheckCircle className="w-3.5 h-3.5" />, label: 'Safe',    cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
        pending:  { icon: <Clock className="w-3.5 h-3.5" />, label: 'Pending',  cls: 'bg-amber-50 text-amber-600 border-amber-200' },
    };
    const { icon, label, cls } = cfg[status] || cfg.pending;
    return (
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${cls}`}>
            {icon} {label}
        </span>
    );
}

export default function EmailDetailPanel({ email, savedTriage, onTriageComplete, onClose }) {
    const [triageResult, setTriageResult] = useState(
        savedTriage ? {
            is_real_deadline: savedTriage.is_real_deadline,
            action_required: savedTriage.action_required,
            deadline_datetime: savedTriage.deadline_datetime,
            reasoning: savedTriage.reasoning,
            trigger_call: savedTriage.trigger_call,
        } : null
    );
    const [callResult, setCallResult] = useState(
        savedTriage
            ? { triggered: savedTriage.trigger_call, sid: savedTriage.called ? 'persisted' : null, scheduled: false, blocked: false }
            : null
    );
    const [called, setCalled] = useState(savedTriage?.called ?? false);
    const [triaging, setTriaging] = useState(false);
    const [triageError, setTriageError] = useState('');

    // Reset triage state when a new email is selected
    useEffect(() => {
        setTriageResult(savedTriage ? {
            is_real_deadline: savedTriage.is_real_deadline,
            action_required: savedTriage.action_required,
            deadline_datetime: savedTriage.deadline_datetime,
            reasoning: savedTriage.reasoning,
            trigger_call: savedTriage.trigger_call,
        } : null);
        setCallResult(savedTriage
            ? { triggered: savedTriage.trigger_call, sid: savedTriage.called ? 'persisted' : null, scheduled: false, blocked: false }
            : null);
        setCalled(savedTriage?.called ?? false);
        setTriageError('');
    }, [email?.id]);

    const handleTriage = async () => {
        setTriaging(true);
        setTriageError('');
        try {
            const { data } = await api.post('/triage/process', {
                emailId: email.id,
                sender: email.sender,
                senderEmail: email.senderEmail,
                subject: email.subject,
                body: email.body,
                headers: email.headers,
            });
            if (!data.filtered) {
                setTriageResult(data.triage);
                setCallResult(data.call);
                if (data.call?.sid && !data.call?.scheduled) setCalled(true);
                onTriageComplete?.(email.id, data);
            } else {
                setTriageResult({ is_real_deadline: false, reasoning: data.message });
            }
        } catch (err) {
            setTriageError(err.response?.data?.detail || err.response?.data?.error || 'AI triage failed. Check your API key.');
        } finally {
            setTriaging(false);
        }
    };

    const triageStatus = called ? 'called' : triageResult ? (triageResult.is_real_deadline ? 'deadline' : 'safe') : 'pending';
    const triageDisabled = triaging || called || (triageResult !== null && !triageError);
    const body = email.body || '';
    const bodyIsHtml = isHtml(body);

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="h-full flex flex-col overflow-hidden"
        >
            {/* ── Header ── */}
            <div className="shrink-0 px-6 py-4 border-b border-white/50">
                <div className="flex items-start justify-between gap-4 mb-3">
                    <h2 className="text-base font-bold text-slate-900 leading-snug flex-1 min-w-0">
                        {email.subject || '(No Subject)'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100/60 transition-all shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Meta row */}
                <div className="flex items-center flex-wrap gap-3 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        <span className="font-medium text-slate-700">{email.sender || email.senderEmail}</span>
                    </div>
                    {email.senderEmail && email.sender && (
                        <div className="flex items-center gap-1">
                            <AtSign className="w-3 h-3" />
                            <span>{email.senderEmail}</span>
                        </div>
                    )}
                    {email.date && (
                        <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{new Date(email.date).toLocaleString()}</span>
                        </div>
                    )}
                </div>

                {/* Triage status + button row */}
                <div className="flex items-center gap-3 mt-3">
                    <TriageBadge status={triageStatus} />

                    {triageError ? (
                        <button
                            onClick={handleTriage}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors"
                        >
                            <RotateCcw className="w-3 h-3" /> Retry Triage
                        </button>
                    ) : (
                        <button
                            onClick={handleTriage}
                            disabled={triageDisabled}
                            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200
                                ${triaging ? 'text-brand-500 bg-brand-50 border-brand-200 cursor-wait'
                                : called ? 'text-violet-700 bg-violet-50 border-violet-200'
                                : triageResult ? 'text-slate-400 bg-slate-50 border-slate-200 cursor-default'
                                : 'text-white border-transparent shadow-md hover:shadow-lg hover:-translate-y-px'}`}
                            style={!triageResult && !triaging ? { background: 'linear-gradient(135deg, #6366f1, #4f46e5)' } : {}}
                        >
                            {triaging ? <><Loader2 className="w-3 h-3 animate-spin" /> Analyzing…</>
                            : called   ? <><Check className="w-3 h-3" /> Call Made</>
                            : triageResult ? <><Check className="w-3 h-3" /> Triaged</>
                            : <><Sparkles className="w-3 h-3" /> Run AI Triage</>}
                        </button>
                    )}
                </div>
            </div>

            {/* ── Body ── */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

                {/* Error message */}
                {triageError && (
                    <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50/80 border border-rose-100 text-sm text-rose-700">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-semibold mb-0.5">Triage failed</p>
                            <p className="text-rose-600">
                                {triageError.includes('GEMINI_API_KEY') ? 'Missing GEMINI_API_KEY in .env file.' : triageError}
                            </p>
                        </div>
                    </div>
                )}

                {/* AI Analysis result */}
                <AnimatePresence>
                    {triageResult && (
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`rounded-2xl p-4 border space-y-2.5 ${
                                triageResult.is_real_deadline
                                    ? 'bg-gradient-to-br from-rose-50 to-rose-100/50 border-rose-200'
                                    : 'bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <Sparkles className={`w-4 h-4 ${triageResult.is_real_deadline ? 'text-rose-500' : 'text-emerald-500'}`} />
                                <span className="text-xs font-bold uppercase tracking-widest text-slate-600">AI Analysis</span>
                            </div>
                            {triageResult.action_required && (
                                <p className="text-sm text-slate-700">
                                    <span className="font-bold text-slate-900">Action needed: </span>{triageResult.action_required}
                                </p>
                            )}
                            {triageResult.deadline_datetime && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Calendar className="w-3.5 h-3.5 text-rose-500" />
                                    <span className="font-semibold text-rose-700">{triageResult.deadline_datetime}</span>
                                </div>
                            )}
                            <p className="text-sm text-slate-500 italic border-l-2 border-slate-300 pl-3 leading-relaxed">
                                "{triageResult.reasoning}"
                            </p>
                            {called && (
                                <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-violet-700">
                                    <PhoneCall className="w-4 h-4" /> Call was successfully initiated
                                </div>
                            )}
                            {callResult?.blocked && (
                                <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-orange-600">
                                    <Phone className="w-4 h-4" /> Call blocked — recipient not verified
                                </div>
                            )}
                            {callResult?.scheduled && (
                                <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-fuchsia-700">
                                    <Clock className="w-4 h-4" /> Call scheduled for {formatDate(callResult?.scheduledFor)}
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Email body */}
                <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Message</p>
                    {body ? (
                        bodyIsHtml ? (
                            <HtmlFrame html={body} />
                        ) : (
                            <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-sans p-5 rounded-2xl glass">
                                {stripHtml(body) || body}
                            </div>
                        )
                    ) : (
                        <p className="text-sm text-slate-400 italic p-5 glass rounded-2xl">No message content.</p>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
