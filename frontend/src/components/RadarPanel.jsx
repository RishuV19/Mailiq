// src/components/RadarPanel.jsx
import { useState, useMemo } from 'react';
import { Radar, Code, Briefcase, GraduationCap, Globe, Check, BellRing, Sparkles, ChevronRight, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar, formatDate } from './EmailCard.jsx';

const RADAR_TOPICS = [
    { id: 'hackathons', keywords: ['hackathon', 'sprint', 'hack2skill', 'unstop'], name: 'Hackathons & Sprints', icon: <Code className="w-4 h-4" />, desc: 'Global coding competitions, AI sprints, and builder events.' },
    { id: 'internships', keywords: ['intern', 'internship', 'co-op', 'stipend'], name: 'Internships', icon: <Briefcase className="w-4 h-4" />, desc: 'Summer roles, co-ops, and new grad roles for students.' },
    { id: 'scholarships', keywords: ['scholarship', 'grant', 'fellowship'], name: 'Scholarships & Grants', icon: <GraduationCap className="w-4 h-4" />, desc: 'Financial aid, student grants, and research fellowships.' },
    { id: 'open_source', keywords: ['open source', 'gsoc', 'mlh'], name: 'Open Source Programs', icon: <Globe className="w-4 h-4" />, desc: 'GSoC, MLH Fellowship, and major open source initiatives.' },
];

export default function RadarPanel({ emails = [], triageMap = {}, onSelectEmail }) {
    const [subs, setSubs] = useState(['hackathons', 'internships']);

    const toggleSub = (id) => {
        setSubs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    // Filter emails to find matches for active subscriptions
    const matchedOpportunities = useMemo(() => {
        if (!emails.length || !subs.length) return [];
        
        // Get all keywords for active subs
        const activeKeywords = subs.flatMap(subId => 
            RADAR_TOPICS.find(t => t.id === subId)?.keywords || []
        ).map(k => k.toLowerCase());

        if (!activeKeywords.length) return [];

        const matches = emails.filter(email => {
            const text = `${email.subject || ''} ${email.snippet || ''} ${email.sender || ''}`.toLowerCase();
            return activeKeywords.some(kw => text.includes(kw));
        });

        // Sort by whether they have an AI deadline first, then by date
        return matches.sort((a, b) => {
            const aTriage = triageMap[a.id];
            const bTriage = triageMap[b.id];
            const aUrgent = aTriage?.is_real_deadline ? 1 : 0;
            const bUrgent = bTriage?.is_real_deadline ? 1 : 0;
            if (aUrgent !== bUrgent) return bUrgent - aUrgent;
            return new Date(b.date || 0) - new Date(a.date || 0);
        });
    }, [emails, subs, triageMap]);

    return (
        <div className="flex-1 h-full overflow-y-auto px-10 py-10 glass-panel">
            <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto"
            >
                {/* ── Header ── */}
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 rounded-[1.25rem] flex items-center justify-center shadow-lg"
                         style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 8px 24px rgba(16,185,129,0.3)' }}>
                        <Radar className="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Opportunity Radar</h2>
                        <p className="text-base text-slate-500 font-medium tracking-tight">AI-powered discovery engine for students & developers</p>
                    </div>
                </div>
                
                <p className="text-slate-600 mb-10 leading-relaxed max-w-2xl text-[15px]">
                    Choose what you're looking for. Radar AI continuously scans the web and your inbox, 
                    extracting high-quality opportunities and injecting them directly into your workflow with 
                    urgent deadline tracking.
                </p>

                {/* ── Subscriptions Grid ── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-12">
                    {RADAR_TOPICS.map(topic => {
                        const active = subs.includes(topic.id);
                        return (
                            <div 
                                key={topic.id}
                                onClick={() => toggleSub(topic.id)}
                                className={`relative p-5 rounded-3xl cursor-pointer transition-all duration-300 border-[0.5px]
                                    ${active 
                                        ? 'bg-[rgba(255,255,255,0.95)] border-emerald-200 shadow-[0_8px_30px_rgba(16,185,129,0.12)] scale-[1.02]' 
                                        : 'glass-card hover:bg-white/70'}`}
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div className={`p-2.5 rounded-2xl ${active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100/80 text-slate-600'}`}>
                                        {topic.icon}
                                    </div>
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-300 ${active ? 'bg-emerald-500 text-white shadow-sm' : 'border border-slate-300 text-transparent'}`}>
                                        <Check className="w-4 h-4" />
                                    </div>
                                </div>
                                <h3 className={`text-[17px] font-bold mb-1.5 tracking-tight ${active ? 'text-emerald-950' : 'text-slate-800'}`}>
                                    {topic.name}
                                </h3>
                                <p className="text-[13px] text-slate-500 leading-relaxed">
                                    {topic.desc}
                                </p>
                            </div>
                        )
                    })}
                </div>
                
                {/* ── Live Matches Feed ── */}
                <div className="pt-8 border-t border-slate-200/50">
                    <div className="flex items-center gap-2 mb-6">
                        <Sparkles className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-xl font-bold text-slate-900 tracking-tight">Your Live Matches</h3>
                        <span className="ml-2 text-xs font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full">{matchedOpportunities.length} found</span>
                    </div>

                    <div className="space-y-4">
                        <AnimatePresence>
                            {matchedOpportunities.length === 0 ? (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 text-center glass-card rounded-3xl">
                                    <p className="text-slate-500">No opportunities found for your current subscriptions.</p>
                                </motion.div>
                            ) : (
                                matchedOpportunities.map((email) => {
                                    const triage = triageMap[email.id];
                                    const isDeadline = triage?.is_real_deadline;
                                    
                                    return (
                                        <motion.div
                                            key={email.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="group flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-3xl glass-card hover:bg-white/90 transition-all border-[0.5px]"
                                        >
                                            <div className="shrink-0 flex items-center gap-4">
                                                <Avatar name={email.sender} email={email.senderEmail} size={12} />
                                            </div>
                                            
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-[15px] font-bold text-slate-900 truncate mb-1">
                                                    {email.subject}
                                                </h4>
                                                <p className="text-[13px] text-slate-500 truncate mb-2">
                                                    {email.snippet || 'No preview available.'}
                                                </p>
                                                
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="badge bg-slate-100 text-slate-600 border-slate-200">{email.sender || email.senderEmail}</span>
                                                    {isDeadline ? (
                                                        <span className="badge bg-rose-100 text-rose-700 border-rose-200 flex items-center gap-1">
                                                            <Clock className="w-3 h-3" /> Deadline
                                                        </span>
                                                    ) : (
                                                        <span className="badge bg-emerald-100 text-emerald-700 border-emerald-200">
                                                            Opportunity
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="shrink-0 flex flex-col items-end gap-2 text-right">
                                                <span className="text-xs font-semibold text-slate-400">
                                                    {formatDate(email.date)}
                                                </span>
                                                <button 
                                                    onClick={() => onSelectEmail?.(email)}
                                                    className="flex items-center gap-1 text-[13px] font-bold text-brand-600 group-hover:translate-x-1 transition-transform"
                                                >
                                                    View Details <ChevronRight className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </motion.div>
                                    );
                                })
                            )}
                        </AnimatePresence>
                    </div>
                </div>

            </motion.div>
        </div>
    );
}
