// src/components/KeywordFilter.jsx
// Sidebar panel to manage keyword routing rules.

import { useState } from 'react';
import { Plus, Trash2, Tag, FolderPlus, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../config/axios.js';

export default function KeywordFilter({ filters = [], onFiltersChange }) {
    const [keyword, setKeyword] = useState('');
    const [heading, setHeading] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAdd = async (e) => {
        e.preventDefault();
        setError('');
        if (!keyword.trim() || !heading.trim()) return;
        setLoading(true);
        try {
            const { data } = await api.post('/gmail/filters', {
                keyword: keyword.trim().toLowerCase(),
                heading: heading.trim(),
            });
            onFiltersChange([...filters, data.filter]);
            setKeyword('');
            setHeading('');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to add rule');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        setLoading(true);
        setError('');
        try {
            await api.delete(`/gmail/filters/${id}`);
            onFiltersChange(filters.filter(f => f.id !== id));
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-5">
            <div>
                <div className="flex items-center gap-2 mb-4">
                    <Tag className="w-4 h-4 text-brand-500" />
                    <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest">Smart Folders</h3>
                </div>

                <form onSubmit={handleAdd} className="space-y-2.5">
                    <input
                        type="text"
                        placeholder="Keyword (e.g. invoice)"
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        className="input-field text-sm"
                        required
                    />
                    <input
                        type="text"
                        placeholder="Folder name (e.g. Finance)"
                        value={heading}
                        onChange={e => setHeading(e.target.value)}
                        className="input-field text-sm"
                        required
                    />
                    {error && <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-lg border border-rose-100">{error}</p>}
                    <button
                        type="submit"
                        disabled={loading || !keyword.trim() || !heading.trim()}
                        className="btn-primary w-full py-2 rounded-xl text-sm disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderPlus className="w-3.5 h-3.5" />}
                        Add Folder Rule
                    </button>
                </form>
            </div>

            {(filters || []).length > 0 && (
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2.5">Active Rules</p>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        <AnimatePresence>
                            {(filters || []).map(f => (
                                <motion.div
                                    key={f.id}
                                    initial={{ opacity: 0, x: -8 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -8 }}
                                    className="group flex items-center justify-between p-2.5 glass-card rounded-xl"
                                >
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-700 truncate">{f.heading}</p>
                                        <p className="text-[11px] text-brand-600 font-medium">"{f.keyword}"</p>
                                    </div>
                                    <button
                                        onClick={() => handleDelete(f.id)}
                                        disabled={loading}
                                        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                </div>
            )}
        </div>
    );
}
