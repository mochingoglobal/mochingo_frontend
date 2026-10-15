'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Contact,
    Search,
    RefreshCw,
    Loader2,
    Calendar,
    ShieldAlert,
    ShieldCheck,
    Edit2,
    Trash2,
    ExternalLink,
    ChevronLeft,
    ChevronRight,
    Phone,
    Mail,
    Globe,
    MapPin,
    Clock,
    X,
    Check,
    AlertCircle,
    User,
    QrCode,
    PlusCircle
} from 'lucide-react';
import { IconInstagram } from '@/components/BrandIcons';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

interface CardOwner {
    _id: string;
    name: string;
    email: string;
    mobile_number?: string;
    profile_picture?: string;
}

interface AdminCardItem {
    id: string;
    _id: string;
    owner_id: CardOwner | null;
    qr_token: string;
    photo_url?: string;
    name?: string;
    role?: string;
    mobile_number?: string;
    email?: string;
    website?: string;
    instagram?: string;
    location?: string;
    activated_at: string;
    expires_at: string;
    subscription_days: number;
    is_active: boolean;
    is_blocked: boolean;
    is_expired: boolean;
    days_left: number;
    created_at: string;
    updated_at: string;
}

interface AdminCardsResponse {
    cards: AdminCardItem[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    stats: {
        total: number;
        active: number;
        expired: number;
        blocked: number;
    };
}

function useDebounce<T>(value: T, delay: number): T {
    const [dv, setDv] = useState<T>(value);
    useEffect(() => {
        const h = setTimeout(() => setDv(value), delay);
        return () => clearTimeout(h);
    }, [value, delay]);
    return dv;
}

export default function AdminCardsPage() {
    const queryClient = useQueryClient();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired' | 'blocked'>('all');
    const debouncedSearch = useDebounce(search, 400);

    // Modal States
    const [editingCard, setEditingCard] = useState<AdminCardItem | null>(null);
    const [expiryModalCard, setExpiryModalCard] = useState<AdminCardItem | null>(null);
    const [newExpiryDate, setNewExpiryDate] = useState('');
    const [deleteModalCard, setDeleteModalCard] = useState<AdminCardItem | null>(null);

    // Edit form state
    const [editForm, setEditForm] = useState({
        name: '',
        role: '',
        mobile_number: '',
        email: '',
        website: '',
        instagram: '',
        location: '',
        is_blocked: false,
    });

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch, statusFilter]);

    // Fetch cards
    const { data, isLoading, isFetching, refetch } = useQuery({
        queryKey: ['admin-cards', page, debouncedSearch, statusFilter],
        queryFn: async () => {
            const res = await api.get<{ data: AdminCardsResponse }>(
                `/admin/cards?page=${page}&limit=20&search=${encodeURIComponent(
                    debouncedSearch
                )}&status=${statusFilter}`
            );
            return res.data.data;
        },
    });

    // Toggle Block / Unblock Mutation
    const toggleBlockMutation = useMutation({
        mutationFn: async ({ id, is_blocked }: { id: string; is_blocked: boolean }) => {
            await api.patch(`/admin/cards/${id}`, { is_blocked });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-cards'] });
        },
    });

    // Extend Expiry Mutation
    const updateExpiryMutation = useMutation({
        mutationFn: async ({ id, expires_at, extend_days }: { id: string; expires_at?: string; extend_days?: number }) => {
            await api.patch(`/admin/cards/${id}`, { expires_at, extend_days });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-cards'] });
            setExpiryModalCard(null);
            setNewExpiryDate('');
        },
    });

    // Update Full Card Mutation
    const updateCardMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
            await api.patch(`/admin/cards/${id}`, payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-cards'] });
            setEditingCard(null);
        },
    });

    // Delete Card Mutation
    const deleteCardMutation = useMutation({
        mutationFn: async (id: string) => {
            await api.delete(`/admin/cards/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-cards'] });
            setDeleteModalCard(null);
        },
    });

    const openEditModal = (card: AdminCardItem) => {
        setEditingCard(card);
        setEditForm({
            name: card.name || '',
            role: card.role || '',
            mobile_number: card.mobile_number || '',
            email: card.email || '',
            website: card.website || '',
            instagram: card.instagram || '',
            location: card.location || '',
            is_blocked: card.is_blocked,
        });
    };

    const openExpiryModal = (card: AdminCardItem) => {
        setExpiryModalCard(card);
        if (card.expires_at) {
            const dateStr = new Date(card.expires_at).toISOString().split('T')[0];
            setNewExpiryDate(dateStr);
        } else {
            setNewExpiryDate('');
        }
    };

    const handleSaveEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingCard) return;
        updateCardMutation.mutate({
            id: editingCard.id,
            payload: editForm,
        });
    };

    const stats = data?.stats || { total: 0, active: 0, expired: 0, blocked: 0 };

    return (
        <div className="flex flex-col max-w-full">
            
            {/* ── Page Header ── */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold mb-1 flex items-center gap-2.5">
                        <Contact className="text-indigo-400" size={28} />
                        Digital Cards
                    </h1>
                    <p className="text-slate-400 text-sm sm:text-base">
                        Manage all digital profiles, 365-day subscription validity, renewal dates, and access controls.
                    </p>
                </div>
            </div>

            {/* ── Summary Stat Cards ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="card p-4 sm:p-5">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Total Cards</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-100">{isLoading ? '—' : stats.total}</p>
                </div>
                <div className="card p-4 sm:p-5 border-emerald-500/20 bg-emerald-500/5">
                    <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" /> Active
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400">{isLoading ? '—' : stats.active}</p>
                </div>
                <div className="card p-4 sm:p-5 border-amber-500/20 bg-amber-500/5">
                    <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400" /> Expired (365d)
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-amber-400">{isLoading ? '—' : stats.expired}</p>
                </div>
                <div className="card p-4 sm:p-5 border-red-500/20 bg-red-500/5">
                    <p className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-400" /> Blocked
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-red-400">{isLoading ? '—' : stats.blocked}</p>
                </div>
            </div>

            {/* ── Main Table Card ── */}
            <div className="card p-4 sm:p-5">
                
                {/* Toolbar */}
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-5">
                    
                    {/* Status Tabs */}
                    <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl border border-white/5 overflow-x-auto">
                        {(['all', 'active', 'expired', 'blocked'] as const).map((s) => (
                            <button
                                key={s}
                                onClick={() => setStatusFilter(s)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                                    statusFilter === s
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>

                    {/* Search & Refresh */}
                    <div className="flex items-center gap-3">
                        <div className="relative w-full sm:w-[280px]">
                            <Search size={14} className="absolute left-3 top-[11px] text-slate-500" />
                            <input
                                className="input input-sm pl-8 w-full"
                                placeholder="Search name, role, phone, token…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            {search && (
                                <button
                                    onClick={() => setSearch('')}
                                    className="absolute right-3 top-[11px] text-slate-500 hover:text-white"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        <button
                            className="btn btn-outline h-[38px]"
                            onClick={() => refetch()}
                            title="Refresh"
                            disabled={isFetching}
                        >
                            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Cardholder</th>
                                <th>Contact Info</th>
                                <th>QR Token</th>
                                <th>Owner</th>
                                <th>Subscription Status</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', padding: 56 }}>
                                        <Loader2 className="animate-spin mx-auto text-indigo-400" size={28} />
                                    </td>
                                </tr>
                            ) : !data?.cards.length ? (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', padding: 56 }}>
                                        <div className="flex flex-col items-center gap-2 text-slate-500">
                                            <Contact size={36} className="opacity-30 mb-1" />
                                            <p className="text-sm font-semibold">
                                                {search || statusFilter !== 'all'
                                                    ? 'No digital cards match your criteria'
                                                    : 'No digital cards created yet'}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.cards.map((card) => {
                                    const cardPublicUrl = `/card/${card.qr_token}`;

                                    return (
                                        <tr key={card.id}>
                                            {/* Cardholder */}
                                            <td>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                                                        {card.photo_url ? (
                                                            <img
                                                                src={card.photo_url}
                                                                alt={card.name || 'Photo'}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <span className="font-bold text-xs text-slate-300">
                                                                {card.name ? card.name.charAt(0).toUpperCase() : 'M'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5">
                                                            <p className="font-bold text-slate-100 text-sm truncate max-w-[160px]">
                                                                {card.name || <span className="italic text-slate-500">Unnamed</span>}
                                                            </p>
                                                            <a
                                                                href={cardPublicUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-slate-500 hover:text-indigo-400 transition-colors"
                                                                title="Open public card view"
                                                            >
                                                                <ExternalLink size={12} />
                                                            </a>
                                                        </div>
                                                        <p className="text-xs text-slate-400 truncate max-w-[160px]">
                                                            {card.role || '—'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Contact Info */}
                                            <td>
                                                <div className="space-y-0.5 text-xs text-slate-300">
                                                    {card.mobile_number && (
                                                        <div className="flex items-center gap-1.5">
                                                            <Phone size={11} className="text-slate-500" />
                                                            <span>{card.mobile_number}</span>
                                                        </div>
                                                    )}
                                                    {card.email && (
                                                        <div className="flex items-center gap-1.5">
                                                            <Mail size={11} className="text-slate-500" />
                                                            <span className="truncate max-w-[160px]">{card.email}</span>
                                                        </div>
                                                    )}
                                                    {card.location && (
                                                        <div className="flex items-center gap-1.5">
                                                            <MapPin size={11} className="text-slate-500" />
                                                            <span className="truncate max-w-[140px]">{card.location}</span>
                                                        </div>
                                                    )}
                                                    {!card.mobile_number && !card.email && !card.location && (
                                                        <span className="text-slate-600">—</span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* QR Token */}
                                            <td>
                                                <code className="px-2 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-xs text-indigo-300 select-all">
                                                    {card.qr_token}
                                                </code>
                                            </td>

                                            {/* Owner */}
                                            <td>
                                                {card.owner_id ? (
                                                    <div>
                                                        <p className="text-xs font-semibold text-slate-200 truncate max-w-[130px]">
                                                            {card.owner_id.name}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500 truncate max-w-[130px]">
                                                            {card.owner_id.email}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-600 text-xs">—</span>
                                                )}
                                            </td>

                                            {/* Subscription & Expiry */}
                                            <td>
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5">
                                                        {card.is_blocked ? (
                                                            <span className="badge bg-red-500/10 text-red-400 border-red-500/20">
                                                                Blocked
                                                            </span>
                                                        ) : card.is_expired ? (
                                                            <span className="badge bg-amber-500/10 text-amber-400 border-amber-500/20">
                                                                Expired
                                                            </span>
                                                        ) : (
                                                            <span className="badge bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                                                                Active ({card.days_left}d left)
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                                                        <Calendar size={11} className="text-slate-500" />
                                                        <span>
                                                            Expires:{' '}
                                                            {card.expires_at ? formatDateTime(card.expires_at).split(',')[0] : '—'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Actions */}
                                            <td>
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {/* Block / Unblock Button */}
                                                    <button
                                                        onClick={() =>
                                                            toggleBlockMutation.mutate({
                                                                id: card.id,
                                                                is_blocked: !card.is_blocked,
                                                            })
                                                        }
                                                        className={`btn btn-sm ${
                                                            card.is_blocked
                                                                ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                                : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                                        }`}
                                                        title={card.is_blocked ? 'Unblock card' : 'Block card'}
                                                        disabled={toggleBlockMutation.isPending}
                                                    >
                                                        {card.is_blocked ? (
                                                            <>
                                                                <ShieldCheck size={12} /> Unblock
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShieldAlert size={12} /> Block
                                                            </>
                                                        )}
                                                    </button>

                                                    {/* Manage Expiry Button */}
                                                    <button
                                                        onClick={() => openExpiryModal(card)}
                                                        className="btn btn-sm btn-outline text-indigo-300 hover:text-white"
                                                        title="Change subscription expiry date"
                                                    >
                                                        <Calendar size={12} />
                                                        Expiry
                                                    </button>

                                                    {/* Edit Button */}
                                                    <button
                                                        onClick={() => openEditModal(card)}
                                                        className="btn btn-sm btn-outline"
                                                        title="Edit details"
                                                    >
                                                        <Edit2 size={12} />
                                                    </button>

                                                    {/* Delete Button */}
                                                    <button
                                                        onClick={() => setDeleteModalCard(card)}
                                                        className="btn btn-sm btn-danger p-2"
                                                        title="Delete card"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {data && data.total_pages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                        <span className="text-xs text-slate-400">
                            Page {data.page} of {data.total_pages} ({data.total} cards)
                        </span>
                        <div className="flex gap-2">
                            <button
                                className="btn btn-outline btn-sm"
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                <ChevronLeft size={14} /> Prev
                            </button>
                            <button
                                className="btn btn-outline btn-sm"
                                onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                                disabled={page === data.total_pages}
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── EXPIRY DATE MANAGEMENT MODAL ── */}
            {expiryModalCard && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                    <div className="bg-[#121620] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                            <div className="flex items-center gap-2 text-indigo-400">
                                <Calendar size={18} />
                                <h3 className="font-bold text-slate-100 text-base">Subscription Expiry</h3>
                            </div>
                            <button
                                onClick={() => setExpiryModalCard(null)}
                                className="text-slate-400 hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <p className="text-xs text-slate-400 uppercase font-semibold">Cardholder</p>
                                <p className="text-sm font-bold text-slate-200 mt-0.5">
                                    {expiryModalCard.name || 'Unnamed'} (Token: {expiryModalCard.qr_token})
                                </p>
                            </div>

                            <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-xs text-slate-300">
                                <div className="flex justify-between mb-1">
                                    <span className="text-slate-400">Current Expiry:</span>
                                    <span className="font-mono font-bold">
                                        {expiryModalCard.expires_at ? formatDateTime(expiryModalCard.expires_at).split(',')[0] : 'None'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Status:</span>
                                    <span>
                                        {expiryModalCard.is_expired ? (
                                            <span className="text-amber-400 font-bold">Expired</span>
                                        ) : (
                                            <span className="text-emerald-400 font-bold">
                                                {expiryModalCard.days_left} days remaining
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </div>

                            {/* Quick Extend Presets */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                                    Quick Extend Presets
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateExpiryMutation.mutate({
                                                id: expiryModalCard.id,
                                                extend_days: 30,
                                            })
                                        }
                                        disabled={updateExpiryMutation.isPending}
                                        className="h-10 rounded-xl bg-white/5 hover:bg-indigo-600 hover:text-white border border-white/10 text-xs font-bold transition-all text-slate-300"
                                    >
                                        +30 Days
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateExpiryMutation.mutate({
                                                id: expiryModalCard.id,
                                                extend_days: 180,
                                            })
                                        }
                                        disabled={updateExpiryMutation.isPending}
                                        className="h-10 rounded-xl bg-white/5 hover:bg-indigo-600 hover:text-white border border-white/10 text-xs font-bold transition-all text-slate-300"
                                    >
                                        +6 Months
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateExpiryMutation.mutate({
                                                id: expiryModalCard.id,
                                                extend_days: 365,
                                            })
                                        }
                                        disabled={updateExpiryMutation.isPending}
                                        className="h-10 rounded-xl bg-white/5 hover:bg-indigo-600 hover:text-white border border-white/10 text-xs font-bold transition-all text-slate-300"
                                    >
                                        +1 Year (365d)
                                    </button>
                                </div>
                            </div>

                            {/* Custom Date Picker */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                                    Or Set Exact Expiration Date
                                </label>
                                <input
                                    type="date"
                                    value={newExpiryDate}
                                    onChange={(e) => setNewExpiryDate(e.target.value)}
                                    className="input w-full text-slate-200"
                                />
                            </div>

                            <div className="flex gap-3 pt-3 border-t border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setExpiryModalCard(null)}
                                    className="btn btn-outline flex-1"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={updateExpiryMutation.isPending || !newExpiryDate}
                                    onClick={() =>
                                        updateExpiryMutation.mutate({
                                            id: expiryModalCard.id,
                                            expires_at: newExpiryDate,
                                        })
                                    }
                                    className="btn btn-primary flex-1 bg-indigo-600 hover:bg-indigo-500"
                                >
                                    {updateExpiryMutation.isPending ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        'Save New Date'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── EDIT CARD DETAILS MODAL ── */}
            {editingCard && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                    <div className="bg-[#121620] border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                        <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-5">
                            <div className="flex items-center gap-2 text-indigo-400">
                                <Edit2 size={18} />
                                <h3 className="font-bold text-slate-100 text-base">Edit Digital Card</h3>
                            </div>
                            <button
                                onClick={() => setEditingCard(null)}
                                className="text-slate-400 hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="label">Name</label>
                                    <input
                                        type="text"
                                        className="input"
                                        value={editForm.name}
                                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                        placeholder="Full Name"
                                    />
                                </div>
                                <div>
                                    <label className="label">Role / Title</label>
                                    <input
                                        type="text"
                                        className="input"
                                        value={editForm.role}
                                        onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                                        placeholder="Designation"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="label">Mobile Number</label>
                                    <input
                                        type="tel"
                                        className="input"
                                        value={editForm.mobile_number}
                                        onChange={(e) => setEditForm({ ...editForm, mobile_number: e.target.value })}
                                        placeholder="+971..."
                                    />
                                </div>
                                <div>
                                    <label className="label">Email Address</label>
                                    <input
                                        type="email"
                                        className="input"
                                        value={editForm.email}
                                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                        placeholder="email@example.com"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="label">Website</label>
                                <input
                                    type="text"
                                    className="input"
                                    value={editForm.website}
                                    onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                                    placeholder="www.example.com"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="label">Instagram</label>
                                    <input
                                        type="text"
                                        className="input"
                                        value={editForm.instagram}
                                        onChange={(e) => setEditForm({ ...editForm, instagram: e.target.value })}
                                        placeholder="@handle"
                                    />
                                </div>
                                <div>
                                    <label className="label">Location</label>
                                    <input
                                        type="text"
                                        className="input"
                                        value={editForm.location}
                                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                                        placeholder="City / Place"
                                    />
                                </div>
                            </div>

                            {/* Block Toggle */}
                            <div className="pt-2">
                                <label className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/10 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={editForm.is_blocked}
                                        onChange={(e) => setEditForm({ ...editForm, is_blocked: e.target.checked })}
                                        className="w-4 h-4 rounded accent-red-500"
                                    />
                                    <div>
                                        <p className="text-xs font-bold text-slate-200">Block this Card</p>
                                        <p className="text-[11px] text-slate-400">
                                            When blocked, opening the card will show the deactivated notice.
                                        </p>
                                    </div>
                                </label>
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setEditingCard(null)}
                                    className="btn btn-outline flex-1"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={updateCardMutation.isPending}
                                    className="btn btn-primary flex-1 bg-indigo-600 hover:bg-indigo-500"
                                >
                                    {updateCardMutation.isPending ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        'Save Changes'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── DELETE CONFIRMATION MODAL ── */}
            {deleteModalCard && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                    <div className="bg-[#121620] border border-red-500/20 rounded-2xl w-full max-w-sm p-6 shadow-2xl text-center">
                        <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                            <Trash2 size={22} />
                        </div>
                        <h3 className="font-bold text-slate-100 text-lg mb-2">Delete Digital Card?</h3>
                        <p className="text-xs text-slate-400 leading-relaxed mb-6">
                            This will delete <span className="text-white font-semibold">{deleteModalCard.name || 'this card'}</span> and reset its QR code (token: <span className="font-mono text-indigo-300">{deleteModalCard.qr_token}</span>) back to unassigned.
                        </p>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => setDeleteModalCard(null)}
                                className="btn btn-outline flex-1"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={deleteCardMutation.isPending}
                                onClick={() => deleteCardMutation.mutate(deleteModalCard.id)}
                                className="btn btn-danger flex-1"
                            >
                                {deleteCardMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
