// src/components/EmailCard.jsx
// Compact email row for the list panel. Clicking opens it in the detail panel.

import { AlertTriangle, CheckCircle, Clock, PhoneCall, Sparkles } from 'lucide-react';

const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
        const d = new Date(dateStr);
        const now = new Date();
        const isToday = d.toDateString() === now.toDateString();
        if (isToday) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        const isThisYear = d.getFullYear() === now.getFullYear();
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(isThisYear ? {} : { year: 'numeric' }) });
    } catch { return ''; }
};

const StatusDot = ({ status }) => {
    const map = {
        called:   'bg-violet-400',
        deadline: 'bg-rose-400',
        safe:     'bg-emerald-400',
        pending:  'bg-amber-300',
    };
    return <span className={`w-2 h-2 rounded-full shrink-0 ${map[status] || map.pending}`} />;
};

// Generate avatar initials + gradient color
function Avatar({ name, email, size = 8 }) {
    const src = name || email || '?';
    const initials = src
        .split(/[\s<@]+/).filter(Boolean)
        .slice(0, 2).map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const gradients = [
        'from-violet-500 to-indigo-600',
        'from-blue-500 to-cyan-600',
        'from-rose-500 to-pink-600',
        'from-teal-500 to-emerald-600',
        'from-orange-500 to-amber-500',
        'from-fuchsia-500 to-purple-600',
    ];
    const idx = src.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % gradients.length;
    return (
        <div className={`w-${size} h-${size} rounded-xl bg-gradient-to-br ${gradients[idx]} flex items-center justify-center text-white text-xs font-bold shadow-sm shrink-0`}>
            {initials || '?'}
        </div>
    );
}

export { Avatar, formatDate };

export default function EmailCard({ email, triageStatus, isSelected, onClick }) {
    const status = triageStatus || 'pending';

    return (
        <div
            onClick={onClick}
            className={`group flex items-start gap-3 px-4 py-3 cursor-pointer transition-all duration-200 border-b border-white/40 last:border-0
                ${isSelected
                    ? 'bg-brand-50/80 border-l-2 border-l-brand-500'
                    : 'hover:bg-white/50 border-l-2 border-l-transparent'
                }`}
        >
            <div className="mt-0.5">
                <Avatar name={email.sender} email={email.senderEmail} size={9} />
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className={`text-sm font-semibold truncate ${isSelected ? 'text-brand-700' : 'text-slate-800'}`}>
                        {email.subject || '(No Subject)'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium shrink-0">{formatDate(email.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                    <StatusDot status={status} />
                    <p className="text-xs text-slate-400 truncate leading-relaxed">{email.snippet || '—'}</p>
                </div>
            </div>
        </div>
    );
}
