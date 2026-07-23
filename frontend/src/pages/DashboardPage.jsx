// src/pages/DashboardPage.jsx
// Main dashboard — 3-panel layout: Left sidebar | Email list | Detail panel

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Inbox, Filter, AlertTriangle, Loader2,
    Tag, Mail, ChevronRight, Search, X,
    FolderOpen, Wifi, RefreshCw, Sparkles,
    Clock, CheckCircle, SlidersHorizontal, Radar
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import Pocket from '../components/Pocket.jsx';
import EmailCard, { Avatar } from '../components/EmailCard.jsx';
import EmailDetailPanel from '../components/EmailDetailPanel.jsx';
import KeywordFilter from '../components/KeywordFilter.jsx';
import RadarPanel from '../components/RadarPanel.jsx';
import api from '../config/axios.js';

// ── Group emails by sender email ──────────────────────────────────────────
const groupBySender = (emails) =>
    Object.values(
        emails.reduce((acc, email) => {
            const key = email.senderEmail || email.sender || 'unknown';
            if (!acc[key]) acc[key] = { sender: email.sender, senderEmail: key, emails: [] };
            acc[key].emails.push(email);
            return acc;
        }, {})
    );

// ── Ambient animated background removed to use CSS mesh gradient ────────

// ── Empty / connect state ────────────────────────────────────────────────
function ConnectPrompt({ onConnect }) {
    return (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="w-24 h-24 rounded-3xl mb-6 flex items-center justify-center shadow-2xl"
                style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
                <Mail className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Connect your Gmail</h2>
            <p className="text-sm text-slate-500 mb-8 max-w-xs leading-relaxed">
                Authorize MailIQ to access your inbox and let AI triage your deadline emails.
            </p>
            <button onClick={onConnect} className="btn-primary px-8 py-3 text-base rounded-2xl gap-2">
                <Wifi className="w-5 h-5" /> Connect Gmail
            </button>
        </div>
    );
}

// ── Left sidebar nav item ─────────────────────────────────────────────────
function SidebarItem({ icon, label, count, active, onClick, color = 'text-slate-500' }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 group
                ${active
                    ? 'text-brand-700 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'}`}
            style={active ? { background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.18)' } : {}}
        >
            <span className={`${active ? 'text-brand-600' : color} group-hover:scale-110 transition-transform`}>{icon}</span>
            <span className="flex-1 text-left truncate">{label}</span>
            {count != null && count > 0 && (
                <span className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${active ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>
                    {count}
                </span>
            )}
        </button>
    );
}

// ── Main DashboardPage ────────────────────────────────────────────────────
export default function DashboardPage() {
    const [searchParams] = useSearchParams();

    // Data state
    const [emails, setEmails]         = useState([]);
    const [filters, setFilters]       = useState([]);
    const [triageMap, setTriageMap]   = useState({});
    const [gmailStatus, setGmailStatus] = useState({ connected: false, email: null });

    // UI state
    const [loading, setLoading]       = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError]           = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [activeView, setActiveView] = useState('inbox'); // inbox | deadline | safe | folder:<name>
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [showFiltersPanel, setShowFiltersPanel] = useState(false);

    // ── Data fetchers ──────────────────────────────────────────────────
    const fetchGmailStatus = useCallback(async () => {
        try { const { data } = await api.get('/gmail/status'); setGmailStatus(data); return data.connected; }
        catch { return false; }
    }, []);

    const fetchFilters = useCallback(async () => {
        try { const { data } = await api.get('/gmail/filters'); setFilters(data.filters || []); }
        catch { /* non-critical */ }
    }, []);

    const fetchEmails = useCallback(async () => {
        try {
            const { data } = await api.get('/gmail/emails?limit=50');
            setEmails(data.emails || []);
            setError('');
        } catch (err) {
            if (err.response?.data?.code !== 'GMAIL_NOT_CONNECTED') {
                setError('Failed to load emails. Try reconnecting Gmail.');
            }
        }
    }, []);

    const fetchTriageResults = useCallback(async () => {
        try { const { data } = await api.get('/triage/results'); setTriageMap(data.results || {}); }
        catch { /* non-critical */ }
    }, []);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        const connected = await fetchGmailStatus();
        await fetchFilters();
        if (connected) await Promise.all([fetchEmails(), fetchTriageResults()]);
        setLoading(false);
    }, [fetchGmailStatus, fetchFilters, fetchEmails, fetchTriageResults]);

    const handleRefresh = useCallback(async () => {
        if (refreshing) return;
        setRefreshing(true);
        await Promise.all([fetchEmails(), fetchTriageResults()]);
        setRefreshing(false);
    }, [refreshing, fetchEmails, fetchTriageResults]);

    const handleTriageComplete = useCallback((emailId, data) => {
        if (!emailId || !data?.triage) return;
        setTriageMap(prev => ({
            ...prev,
            [emailId]: { ...data.triage, called: !!(data.call?.sid && !data.call?.scheduled) },
        }));
    }, []);

    // ── Effects ────────────────────────────────────────────────────────
    useEffect(() => {
        if (searchParams.get('gmail_connected')) setGmailStatus({ connected: true, email: searchParams.get('email') });
        if (searchParams.get('gmail_error')) setError(`Gmail connection failed: ${searchParams.get('gmail_error')}`);
    }, [searchParams]);

    useEffect(() => { loadDashboard(); }, [loadDashboard]);

    // ── Computed data ──────────────────────────────────────────────────
    const { keywordFolders, normalEmails } = useMemo(() => {
        const safeFilters = Array.isArray(filters) ? filters : [];
        const folders = {};
        
        // Always initialize all folders so they show up in the sidebar even if empty
        for (const f of safeFilters) {
            if (f?.heading) {
                if (!folders[f.heading]) folders[f.heading] = [];
            }
        }

        if (!safeFilters.length) return { keywordFolders: folders, normalEmails: emails };
        
        const normal = [];
        for (const email of emails) {
            const text = `${email.subject || ''} ${email.snippet || ''} ${email.sender || ''} ${email.senderEmail || ''}`.toLowerCase();
            let matched = false;
            for (const f of safeFilters) {
                if (f?.keyword && text.includes(f.keyword.toLowerCase())) {
                    if (!folders[f.heading]) folders[f.heading] = [];
                    folders[f.heading].push(email);
                    matched = true;
                    break;
                }
            }
            if (!matched) normal.push(email);
        }
        return { keywordFolders: folders, normalEmails: normal };
    }, [emails, filters]);

    const normalPockets = useMemo(() => groupBySender(normalEmails), [normalEmails]);

    const deadlineEmails = useMemo(() =>
        emails.filter(e => triageMap[e.id]?.is_real_deadline),
    [emails, triageMap]);

    const safeEmails = useMemo(() =>
        emails.filter(e => triageMap[e.id] && !triageMap[e.id].is_real_deadline),
    [emails, triageMap]);

    // ── Active view filtering + search ─────────────────────────────────
    const emailsForView = useMemo(() => {
        let list = [];
        if (activeView === 'inbox')    list = normalEmails;
        else if (activeView === 'deadline') list = deadlineEmails;
        else if (activeView === 'safe')    list = safeEmails;
        else if (activeView.startsWith('folder:')) {
            const name = activeView.slice(7);
            list = keywordFolders[name] || [];
        }
        if (!searchTerm.trim()) return list;
        const t = searchTerm.toLowerCase();
        return list.filter(e =>
            e.subject?.toLowerCase().includes(t) ||
            e.sender?.toLowerCase().includes(t) ||
            e.senderEmail?.toLowerCase().includes(t) ||
            e.snippet?.toLowerCase().includes(t)
        );
    }, [activeView, normalEmails, deadlineEmails, safeEmails, keywordFolders, searchTerm]);

    const pocketsForView = useMemo(() => {
        if (activeView !== 'inbox') return null; // flat list for filtered views
        if (!searchTerm.trim()) return normalPockets;
        const t = searchTerm.toLowerCase();
        return normalPockets.filter(p =>
            p.sender?.toLowerCase().includes(t) ||
            p.senderEmail?.toLowerCase().includes(t) ||
            p.emails.some(e => e.subject?.toLowerCase().includes(t) || e.snippet?.toLowerCase().includes(t))
        );
    }, [activeView, normalPockets, searchTerm]);

    const handleConnectGmail = () => { window.location.href = '/api/gmail/auth'; };
    const handleGmailDisconnected = () => { setGmailStatus({ connected: false, email: null }); setEmails([]); setSelectedEmail(null); };

    // ── Flat email list for non-inbox views ───────────────────────────
    const renderFlatList = () => (
        emailsForView.map(email => {
            const triage = triageMap[email.id];
            const status = triage?.called ? 'called' : triage?.is_real_deadline ? 'deadline' : triage ? 'safe' : 'pending';
            return (
                <EmailCard
                    key={email.id}
                    email={email}
                    triageStatus={status}
                    isSelected={selectedEmail?.id === email.id}
                    onClick={() => setSelectedEmail(email)}
                />
            );
        })
    );

    // ── Render ────────────────────────────────────────────────────────
    return (
        <div className="h-screen flex flex-col overflow-hidden apple-bg relative">
            <Navbar
                gmailConnected={gmailStatus.connected}
                gmailEmail={gmailStatus.email}
                onConnectGmail={handleConnectGmail}
                onRefresh={handleRefresh}
                refreshing={refreshing}
                onGmailDisconnected={handleGmailDisconnected}
            />

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center glass-card">
                            <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
                        </div>
                        <p className="text-sm font-medium text-slate-500">Loading your inbox…</p>
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex min-h-0">
                    {/* ═══════════════ LEFT SIDEBAR ═══════════════ */}
                    <aside className="glass-sidebar w-60 shrink-0 flex flex-col overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-3 space-y-1">
                            {/* Account pill */}
                            {gmailStatus.connected && (
                                <div className="mb-4 px-2 py-2.5 rounded-2xl glass-card">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                                            {(gmailStatus.email || 'G')[0].toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-800 truncate">{gmailStatus.email}</p>
                                            <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Connected
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Navigation */}
                            <SidebarItem
                                icon={<Inbox className="w-4 h-4" />}
                                label="Inbox"
                                count={normalEmails.length}
                                active={activeView === 'inbox'}
                                onClick={() => setActiveView('inbox')}
                            />
                            <SidebarItem
                                icon={<Radar className="w-4 h-4" />}
                                label="Radar"
                                active={activeView === 'radar'}
                                onClick={() => setActiveView('radar')}
                                color="text-emerald-500"
                            />
                            <SidebarItem
                                icon={<AlertTriangle className="w-4 h-4" />}
                                label="Deadlines"
                                count={deadlineEmails.length}
                                active={activeView === 'deadline'}
                                onClick={() => setActiveView('deadline')}
                                color="text-rose-400"
                            />
                            <SidebarItem
                                icon={<CheckCircle className="w-4 h-4" />}
                                label="Safe"
                                count={safeEmails.length}
                                active={activeView === 'safe'}
                                onClick={() => setActiveView('safe')}
                                color="text-emerald-400"
                            />

                            {/* Smart folders */}
                            {Object.keys(keywordFolders).length > 0 && (
                                <div className="pt-3">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-3 mb-2">Smart Folders</p>
                                    {Object.entries(keywordFolders).map(([name, msgs]) => (
                                        <SidebarItem
                                            key={name}
                                            icon={<FolderOpen className="w-4 h-4" />}
                                            label={name}
                                            count={msgs.length}
                                            active={activeView === `folder:${name}`}
                                            onClick={() => setActiveView(`folder:${name}`)}
                                            color="text-violet-400"
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Filter rules button */}
                            <div className="pt-3 border-t border-white/40 mt-2">
                                <button
                                    onClick={() => setShowFiltersPanel(v => !v)}
                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all
                                        ${showFiltersPanel ? 'text-brand-700 bg-brand-50/60 border border-brand-200/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/20'}`}
                                >
                                    <Tag className="w-4 h-4" />
                                    <span>Manage Folders</span>
                                </button>
                            </div>
                        </div>

                        {/* Filter rules panel (slide up inside sidebar) */}
                        <AnimatePresence>
                            {showFiltersPanel && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.25 }}
                                    className="overflow-hidden border-t border-white/40"
                                >
                                    <div className="p-4">
                                        <KeywordFilter filters={filters} onFiltersChange={setFilters} />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </aside>

                    {/* ═══════════════ RADAR VIEW ═══════════════ */}
                    {activeView === 'radar' ? (
                        <RadarPanel 
                            emails={emails} 
                            triageMap={triageMap}
                            onSelectEmail={(email) => {
                                setSelectedEmail(email);
                                setActiveView('inbox');
                            }}
                        />
                    ) : (
                        <>
                            {/* ═══════════════ EMAIL LIST PANEL ═══════════════ */}
                            <div className="w-80 shrink-0 flex flex-col overflow-hidden glass-list">
                                {/* List header */}
                                <div className="shrink-0 px-4 py-3 border-b border-white/50 bg-white/40">
                            <div className="flex items-center justify-between mb-2.5">
                                <h2 className="text-sm font-bold text-slate-800 capitalize">
                                    {activeView === 'inbox' ? 'Inbox' : activeView.startsWith('folder:') ? activeView.slice(7) : activeView.charAt(0).toUpperCase() + activeView.slice(1)}
                                </h2>
                                <span className="text-xs text-slate-400 font-medium">{emails.length} mails</span>
                            </div>
                            {/* Search */}
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search…"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="input-field pl-9 pr-8 py-2 text-xs"
                                />
                                {searchTerm && (
                                    <button onClick={() => setSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Error banner */}
                        {error && (
                            <div className="mx-3 mt-3 flex items-center gap-2 p-3 rounded-xl bg-rose-50/80 border border-rose-200 text-xs text-rose-700">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span className="flex-1 text-xs">{error}</span>
                                <button onClick={handleConnectGmail} className="shrink-0 font-bold text-rose-600 hover:underline">Reconnect</button>
                            </div>
                        )}

                        {/* Not connected */}
                        {!gmailStatus.connected && !error && (
                            <div className="flex-1 flex items-center justify-center p-6">
                                <ConnectPrompt onConnect={handleConnectGmail} />
                            </div>
                        )}

                        {/* Email list */}
                        {gmailStatus.connected && (
                            <div className="flex-1 overflow-y-auto">
                                {/* Inbox view — pocket groups */}
                                {activeView === 'inbox' && pocketsForView && (
                                    pocketsForView.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                                            <Inbox className="w-10 h-10 text-slate-300 mb-3" />
                                            <p className="text-sm font-semibold text-slate-500">No emails found</p>
                                        </div>
                                    ) : (
                                        pocketsForView.map(pocket => (
                                            <Pocket
                                                key={pocket.senderEmail}
                                                {...pocket}
                                                triageMap={triageMap}
                                                onTriageComplete={handleTriageComplete}
                                                selectedEmailId={selectedEmail?.id}
                                                onSelectEmail={setSelectedEmail}
                                            />
                                        ))
                                    )
                                )}

                                {/* Other views — flat list */}
                                {activeView !== 'inbox' && (
                                    emailsForView.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                                            <Inbox className="w-10 h-10 text-slate-300 mb-3" />
                                            <p className="text-sm font-semibold text-slate-500">No emails here</p>
                                        </div>
                                    ) : renderFlatList()
                                )}
                            </div>
                        )}
                    </div>

                    {/* ═══════════════ DETAIL PANEL ═══════════════ */}
                    <div className="flex-1 overflow-hidden glass-panel rounded-tl-2xl mt-2 ml-2 shadow-sm border-l border-t border-white/80">
                        <AnimatePresence mode="wait">
                            {selectedEmail ? (
                                <EmailDetailPanel
                                    key={selectedEmail.id}
                                    email={selectedEmail}
                                    savedTriage={triageMap[selectedEmail.id] ?? null}
                                    onTriageComplete={handleTriageComplete}
                                    onClose={() => setSelectedEmail(null)}
                                />
                            ) : (
                                <motion.div
                                    key="empty"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="h-full flex flex-col items-center justify-center text-center p-8"
                                >
                                    {!gmailStatus.connected ? (
                                        <ConnectPrompt onConnect={handleConnectGmail} />
                                    ) : (
                                        <>
                                            <div className="w-20 h-20 rounded-3xl mb-6 glass-card flex items-center justify-center">
                                                <Mail className="w-10 h-10 text-slate-300" />
                                            </div>
                                            <h3 className="text-xl font-bold text-slate-700 mb-2 tracking-tight">Select an email</h3>
                                            <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
                                                Choose an email from the list to read it and run AI triage.
                                            </p>
                                        </>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
