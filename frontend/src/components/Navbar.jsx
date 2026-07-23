// src/components/Navbar.jsx
import { useState } from 'react';
import { MessageSquare, LogOut, Wifi, WifiOff, RefreshCw, Unlink, Loader2, ChevronDown, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../config/axios.js';

export default function Navbar({ gmailConnected, gmailEmail, onConnectGmail, onRefresh, refreshing, onGmailDisconnected }) {
    const { user, logout } = useAuth();
    const [loggingOut, setLoggingOut] = useState(false);
    const [disconnecting, setDisconnecting] = useState(false);
    const [showUserMenu, setShowUserMenu] = useState(false);

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
    };

    const handleDisconnect = async () => {
        setDisconnecting(true);
        try {
            await api.delete('/gmail/disconnect');
            onGmailDisconnected?.();
        } catch (err) {
            console.error(err);
        } finally {
            setDisconnecting(false);
        }
    };

    return (
        <nav className="glass-nav sticky top-0 z-50 h-14">
            <div className="h-full max-w-[1600px] mx-auto px-5 flex items-center justify-between gap-4">

                {/* ── Logo ── */}
                <div className="flex items-center gap-2.5 shrink-0">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center shadow-md"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>
                        <MessageSquare className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-base font-bold text-slate-900 tracking-tight">MailIQ</span>
                </div>

                {/* ── Right controls ── */}
                <div className="flex items-center gap-2">

                    {/* Gmail status */}
                    {gmailConnected ? (
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass text-xs font-semibold text-emerald-700 border-emerald-200/60">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="hidden sm:inline truncate max-w-[150px]">{gmailEmail || 'Gmail connected'}</span>
                                <span className="sm:hidden">Connected</span>
                            </div>
                            <button
                                onClick={onRefresh}
                                disabled={refreshing}
                                className="p-2 rounded-xl glass text-slate-500 hover:text-brand-600 transition-all hover:scale-105 disabled:opacity-40"
                                title="Refresh inbox"
                            >
                                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand-500' : ''}`} />
                            </button>
                            <button
                                onClick={handleDisconnect}
                                disabled={disconnecting}
                                className="p-2 rounded-xl glass text-slate-400 hover:text-rose-500 transition-all hover:scale-105 disabled:opacity-40"
                                title="Disconnect Gmail"
                            >
                                {disconnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlink className="w-4 h-4" />}
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={onConnectGmail}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass text-xs font-semibold text-amber-700 hover:bg-amber-50/50 transition-all"
                        >
                            <WifiOff className="w-3.5 h-3.5" />
                            Connect Gmail
                        </button>
                    )}

                    <div className="w-px h-5 bg-slate-200" />

                    {/* User menu */}
                    <div className="relative">
                        <button
                            onClick={() => setShowUserMenu(v => !v)}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass text-sm font-medium text-slate-600 hover:text-slate-900 transition-all"
                        >
                            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
                                <User className="w-3.5 h-3.5 text-white" />
                            </div>
                            <span className="hidden sm:inline max-w-[100px] truncate text-xs">{user?.phone}</span>
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                        </button>

                        {showUserMenu && (
                            <div className="absolute right-0 top-full mt-2 w-48 glass rounded-2xl shadow-xl overflow-hidden z-50 animate-fade-in">
                                <div className="px-4 py-3 border-b border-white/40">
                                    <p className="text-xs text-slate-500">Signed in as</p>
                                    <p className="text-sm font-semibold text-slate-800 truncate">{user?.phone}</p>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    disabled={loggingOut}
                                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50/50 transition-colors"
                                >
                                    {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                                    Sign out
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}
