// src/components/Pocket.jsx
// Sender group (pocket) – shows a sender header + collapsible email list rows.

import { useState } from 'react';
import { ChevronDown, Mail, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar } from './EmailCard.jsx';
import EmailCard from './EmailCard.jsx';

// Extract a readable service name from email address or sender string
function getSenderDisplayName(sender, senderEmail) {
    // If we have a display name like "LinkedIn <invitations@linkedin.com>", use it directly
    if (sender && !sender.includes('@')) return sender;
    // From the email, extract domain and capitalise
    if (senderEmail) {
        const domain = senderEmail.split('@')[1] || '';
        const service = domain.split('.')[0];
        return service ? service.charAt(0).toUpperCase() + service.slice(1) : senderEmail;
    }
    return 'Unknown';
}

export default function Pocket({ sender, senderEmail, emails, triageMap = {}, onTriageComplete, selectedEmailId, onSelectEmail }) {
    const [open, setOpen] = useState(false);

    const deadlineCount = emails.filter(e => triageMap[e.id]?.is_real_deadline).length;
    const displayName = getSenderDisplayName(sender, senderEmail);

    return (
        <div className={`transition-all duration-200 rounded-none border-b border-white/40 last:border-0`}>
            {/* ── Sender header ── */}
            <button
                onClick={() => setOpen(v => !v)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors
                    ${open ? 'bg-white/30' : 'hover:bg-white/20'}`}
                aria-expanded={open}
            >
                <Avatar name={sender} email={senderEmail} size={8} />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800 truncate">{displayName}</span>
                        {deadlineCount > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] font-bold text-rose-600 bg-rose-100 rounded-full px-1.5 py-0.5 border border-rose-200 shrink-0">
                                <AlertTriangle className="w-2.5 h-2.5" />{deadlineCount}
                            </span>
                        )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{senderEmail}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-400 font-medium bg-slate-100/80 rounded-full px-2 py-0.5 border border-slate-200/60">
                        {emails.length}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {/* ── Email rows ── */}
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeInOut' }}
                        className="overflow-hidden"
                    >
                        <div className="border-t border-white/30 bg-white/10">
                            {emails.map(email => {
                                const triage = triageMap[email.id];
                                const status = triage?.called ? 'called'
                                    : triage?.is_real_deadline ? 'deadline'
                                    : triage ? 'safe' : 'pending';
                                return (
                                    <EmailCard
                                        key={email.id}
                                        email={email}
                                        triageStatus={status}
                                        isSelected={selectedEmailId === email.id}
                                        onClick={() => onSelectEmail(email)}
                                    />
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
