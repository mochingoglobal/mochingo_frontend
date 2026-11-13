'use client';

import { useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
    ArrowDown, ArrowUp, Briefcase, ChevronDown, ChevronLeft, ChevronRight,
    ChevronsUpDown, Loader2, LogIn, MapPin, Phone, QrCode, RefreshCw, Search, Users, X,
} from 'lucide-react';
import api from '@/lib/api';
import UserAvatar from '@/components/admin-users/UserAvatar';
import UserDetailSheet from '@/components/admin-users/UserDetailSheet';
import {
    FILTER_OPTIONS, JOINED_OPTIONS, SORT_OPTIONS, formatDate, timeAgo,
} from '@/components/admin-users/types';
import type {
    AdminUser, AdminUsersResponse, FreeQrStats, JoinedRange, UserFilter, UserSort,
} from '@/components/admin-users/types';

// Theme: black surfaces, off-white text. Off-white is used as the single accent colour
// (active chip, count pills, primary buttons, the highlighted stat tile).

// ─── Helpers ─────────────────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
    const [dv, setDv] = useState<T>(value);
    useEffect(() => {
        const h = setTimeout(() => setDv(value), delay);
        return () => clearTimeout(h);
    }, [value, delay]);
    return dv;
}

const SORT_DIRECTION: Record<UserSort, 'asc' | 'desc'> = {
    newest: 'desc',
    oldest: 'asc',
    name_asc: 'asc',
    name_desc: 'desc',
    free_qr_desc: 'desc',
    free_qr_asc: 'asc',
    free_qr_recent: 'desc',
};

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat';

const control =
    'h-11 w-full rounded-full border border-white/12 bg-white/[0.04] text-sm font-semibold text-mochingo-warm-oat transition-colors hover:border-mochingo-warm-oat/50 focus:border-mochingo-warm-oat/70';

// ─── Pieces ──────────────────────────────────────────────────────────────────

function StatTile({ label, value, sub, invert = false }: { label: string; value: string | number; sub?: string; invert?: boolean }) {
    return (
        <div
            className={`rounded-2xl border p-4 sm:p-5 ${
                invert
                    ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black'
                    : 'border-white/10 bg-white/[0.03] text-mochingo-warm-oat'
            }`}
        >
            <p className={`text-[10.5px] font-bold uppercase tracking-[0.16em] ${invert ? 'text-mochingo-rich-black/55' : 'text-mochingo-warm-oat/50'}`}>
                {label}
            </p>
            <p className="mt-2 text-3xl font-black leading-none tracking-tight tabular-nums sm:text-4xl">{value}</p>
            <p className={`mt-2 min-h-4 truncate text-xs ${invert ? 'text-mochingo-rich-black/55' : 'text-mochingo-warm-oat/45'}`}>{sub ?? ' '}</p>
        </div>
    );
}

function FilterSelect<T extends string>({
    label, value, onChange, options, className = '',
}: {
    label: string;
    value: T;
    onChange: (v: T) => void;
    options: { value: T; label: string }[];
    className?: string;
}) {
    return (
        <label className={`relative block ${className}`}>
            <span className="sr-only">{label}</span>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value as T)}
                // colorScheme makes the native dropdown list dark as well.
                style={{ colorScheme: 'dark' }}
                className={`${control} cursor-pointer appearance-none pl-4 pr-10 ${focusRing}`}
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {label}: {o.label}
                    </option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mochingo-warm-oat/50" aria-hidden />
        </label>
    );
}

function SortHeader({
    label, first, second, sort, onSort, align = 'left',
}: {
    label: string;
    /** Sort applied on first click, and the one it flips to on the next click. */
    first: UserSort;
    second: UserSort;
    sort: UserSort;
    onSort: (s: UserSort) => void;
    align?: 'left' | 'center';
}) {
    const active = sort === first || sort === second;
    const dir = active ? SORT_DIRECTION[sort] : null;
    return (
        <th
            scope="col"
            aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
            className={`border-b-0 px-4 py-3.5 ${align === 'center' ? 'text-center' : 'text-left'}`}
        >
            <button
                type="button"
                onClick={() => onSort(sort === first ? second : first)}
                className={`inline-flex items-center gap-1.5 rounded-md text-[10.5px] font-bold uppercase tracking-[0.14em] transition-colors ${focusRing} ${
                    active ? 'text-mochingo-warm-oat' : 'text-mochingo-warm-oat/45 hover:text-mochingo-warm-oat'
                }`}
            >
                {label}
                {dir === 'asc' ? <ArrowUp size={12} /> : dir === 'desc' ? <ArrowDown size={12} /> : <ChevronsUpDown size={12} className="opacity-60" />}
            </button>
        </th>
    );
}

const thPlain = 'border-b-0 px-4 py-3.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-mochingo-warm-oat/45';

function FreeQrCount({ user }: { user: AdminUser }) {
    const has = user.free_qr_count > 0;
    return (
        <span
            className={`inline-flex min-w-[2.25rem] items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                has ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'border border-white/15 text-mochingo-warm-oat/40'
            }`}
        >
            <QrCode size={11} aria-hidden /> {user.free_qr_count}
        </span>
    );
}

const FreeQrLoginTag = () => (
    <span className="inline-flex items-center gap-1 rounded-full border border-mochingo-warm-oat/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mochingo-warm-oat/80">
        <LogIn size={9} aria-hidden /> Free QR
    </span>
);

const Dash = () => <span className="text-mochingo-warm-oat/25">—</span>;

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AdminUsersPage() {
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(25);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<UserFilter>('all');
    const [joined, setJoined] = useState<JoinedRange>('all');
    const [sort, setSort] = useState<UserSort>('newest');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    /** Once the admin picks a sort themselves, switching filters no longer changes it. */
    const sortTouched = useRef(false);
    const debouncedSearch = useDebounce(search, 400);

    const { data, isLoading, isFetching, isPlaceholderData, isError, refetch } = useQuery({
        queryKey: ['admin-users', page, limit, debouncedSearch, filter, joined, sort],
        queryFn: async () => {
            const params = new URLSearchParams({
                page: String(page), limit: String(limit), search: debouncedSearch, filter, joined, sort,
            });
            const res = await api.get<{ data: AdminUsersResponse }>(`/admin/users?${params.toString()}`);
            return res.data.data;
        },
        placeholderData: keepPreviousData,
    });

    const { data: freeQrStats, refetch: refetchStats } = useQuery({
        queryKey: ['admin-free-qr-stats'],
        queryFn: async () => {
            const res = await api.get<{ data: FreeQrStats }>('/admin/free-qr/stats');
            return res.data.data;
        },
        staleTime: 30_000,
    });

    const counts = data?.counts;
    const users = data?.users ?? [];
    const total = data?.total ?? 0;
    const hasActiveFilters = filter !== 'all' || joined !== 'all' || search.trim() !== '';

    const selectFilter = (f: UserFilter) => {
        setFilter(f);
        setPage(1);
        if (!sortTouched.current) setSort(f.startsWith('free_qr') ? 'free_qr_recent' : 'newest');
    };
    const changeSort = (s: UserSort) => {
        sortTouched.current = true;
        setSort(s);
        setPage(1);
    };
    const clearAll = () => {
        sortTouched.current = false;
        setFilter('all');
        setJoined('all');
        setSearch('');
        setSort('newest');
        setPage(1);
    };

    const rangeStart = total === 0 ? 0 : (page - 1) * limit + 1;
    const rangeEnd = Math.min(total, page * limit);

    return (
        <>
            {selectedUserId && <UserDetailSheet userId={selectedUserId} onClose={() => setSelectedUserId(null)} />}

            <div className="mx-auto flex w-full max-w-[1400px] flex-col">
                {/* Header */}
                <header className="mb-7 sm:mb-9">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-mochingo-warm-oat/45">Admin</p>
                    <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Users</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mochingo-warm-oat/60 sm:text-base">
                        Everyone who has signed in, including people using the free QR generator. Open a user to see the links they generated.
                    </p>
                </header>

                {/* Stats */}
                <section aria-label="Summary" className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <StatTile label="Total users" value={counts ? counts.all : '—'} sub={counts ? `${counts.has_qr} with QR codes` : undefined} />
                    <StatTile label="Free QR users" value={counts ? counts.free_qr : '—'} sub={counts ? `${counts.free_qr_login} signed in via Free QR` : undefined} />
                    <StatTile label="Free QRs generated" value={freeQrStats ? freeQrStats.total_generations : '—'} sub={freeQrStats ? `${freeQrStats.generations_today} today` : undefined} />
                    <StatTile invert label="Last 7 days" value={freeQrStats ? freeQrStats.generations_last_7_days : '—'} sub={freeQrStats ? `${freeQrStats.unique_users_generated} people generated` : undefined} />
                </section>

                {/* Panel */}
                <section className="rounded-3xl border border-white/10 bg-white/[0.025] p-4 text-mochingo-warm-oat shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] sm:p-6">
                    {/* Segment chips */}
                    <div role="tablist" aria-label="User segments" className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {FILTER_OPTIONS.map((chip) => {
                            const active = filter === chip.value;
                            return (
                                <button
                                    key={chip.value}
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => selectFilter(chip.value)}
                                    className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                                        active
                                            ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black'
                                            : 'border-white/12 bg-white/[0.03] text-mochingo-warm-oat/75 hover:border-mochingo-warm-oat/50 hover:text-mochingo-warm-oat'
                                    }`}
                                >
                                    {chip.label}
                                    <span className={`rounded-full px-2 text-[11px] font-bold tabular-nums ${active ? 'bg-black/15' : 'bg-white/10'}`}>
                                        {counts ? counts[chip.value] : '—'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Controls */}
                    <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_190px_230px_auto_auto]">
                        <div className="relative sm:col-span-2 lg:col-span-1">
                            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mochingo-warm-oat/40" aria-hidden />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                placeholder="Search name, email, mobile, place…"
                                aria-label="Search users"
                                style={{ colorScheme: 'dark' }}
                                className={`${control} pl-11 pr-4 font-medium outline-none placeholder:text-mochingo-warm-oat/35`}
                            />
                        </div>
                        <FilterSelect label="Joined" value={joined} onChange={(v) => { setJoined(v); setPage(1); }} options={JOINED_OPTIONS} />
                        <FilterSelect label="Sort" value={sort} onChange={changeSort} options={SORT_OPTIONS} />
                        <FilterSelect label="Show" value={String(limit)} onChange={(v) => { setLimit(Number(v)); setPage(1); }} options={[{ value: '25', label: '25' }, { value: '50', label: '50' }, { value: '100', label: '100' }]} className="hidden lg:block" />
                        <button
                            type="button"
                            onClick={() => { refetch(); refetchStats(); }}
                            aria-label="Refresh"
                            title="Refresh"
                            className={`hidden h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-mochingo-warm-oat/70 transition-colors hover:border-mochingo-warm-oat/50 hover:text-mochingo-warm-oat lg:flex ${focusRing}`}
                        >
                            <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
                        </button>
                    </div>

                    {/* Result summary */}
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <p className="flex items-center gap-2 text-mochingo-warm-oat/60">
                            <Users size={15} aria-hidden />
                            {isLoading ? 'Loading users…' : total === 0 ? 'No users' : <>Showing <strong className="font-bold text-mochingo-warm-oat">{rangeStart}–{rangeEnd}</strong> of <strong className="font-bold text-mochingo-warm-oat">{total}</strong></>}
                            {isFetching && !isLoading && <Loader2 size={13} className="animate-spin" aria-hidden />}
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearAll}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-mochingo-warm-oat/70 transition-colors hover:bg-white/10 hover:text-mochingo-warm-oat ${focusRing}`}
                            >
                                <X size={12} aria-hidden /> Clear filters
                            </button>
                        )}
                    </div>

                    {isError ? (
                        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-14 text-center">
                            <p className="text-sm font-semibold">Could not load users</p>
                            <button type="button" onClick={() => refetch()} className="mt-3 rounded-full bg-mochingo-warm-oat px-5 py-2 text-sm font-bold text-mochingo-rich-black">Try again</button>
                        </div>
                    ) : isLoading ? (
                        <div className="space-y-2" aria-busy>
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="h-[68px] animate-pulse rounded-2xl bg-white/[0.05]" />
                            ))}
                        </div>
                    ) : users.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
                            <Users className="mx-auto mb-3 h-8 w-8 text-mochingo-warm-oat/25" aria-hidden />
                            <p className="text-sm font-semibold">
                                {search.trim() ? 'No users match your search' : filter !== 'all' ? 'No users in this segment yet' : 'No users yet'}
                            </p>
                            {hasActiveFilters && (
                                <button type="button" onClick={clearAll} className="mt-4 rounded-full bg-mochingo-warm-oat px-5 py-2 text-sm font-bold text-mochingo-rich-black">
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className={`transition-opacity ${isPlaceholderData ? 'opacity-60' : 'opacity-100'}`}>
                            {/* Desktop table */}
                            <div className="hidden overflow-hidden rounded-2xl border border-white/10 md:block">
                                <table className="w-full border-collapse text-sm">
                                    {/* globals.css has dark-theme table styles (row borders/hover); explicit utility classes here keep this table consistent. */}
                                    <thead className="border-b border-white/10 bg-white/[0.04]">
                                        <tr className="border-b-0 bg-transparent">
                                            <SortHeader label="User" first="name_asc" second="name_desc" sort={sort} onSort={changeSort} />
                                            <th scope="col" className={`${thPlain} text-left`}>Contact</th>
                                            <th scope="col" className={`${thPlain} hidden text-left xl:table-cell`}>Business</th>
                                            <th scope="col" className={`${thPlain} text-center`}>QRs</th>
                                            <SortHeader label="Free QRs" first="free_qr_desc" second="free_qr_asc" sort={sort} onSort={changeSort} align="center" />
                                            <SortHeader label="Joined" first="newest" second="oldest" sort={sort} onSort={changeSort} />
                                            <th scope="col" className="w-10 border-b-0" aria-hidden />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map((u) => (
                                            <tr
                                                key={u.id}
                                                tabIndex={0}
                                                role="button"
                                                aria-label={`Open details for ${u.name}`}
                                                onClick={() => setSelectedUserId(u.id)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        setSelectedUserId(u.id);
                                                    }
                                                }}
                                                className={`group cursor-pointer border-b border-white/[0.07] transition-colors last:border-b-0 hover:bg-white/[0.05] ${focusRing}`}
                                            >
                                                <td className="px-4 py-3.5 text-mochingo-warm-oat">
                                                    <div className="flex items-center gap-3">
                                                        <UserAvatar user={u} size={40} />
                                                        <div className="min-w-0">
                                                            <p className="flex items-center gap-2">
                                                                <span className="max-w-[200px] truncate font-bold">{u.name}</span>
                                                                {u.signed_in_via_free_qr && <FreeQrLoginTag />}
                                                            </p>
                                                            <p className="max-w-[260px] truncate text-xs text-mochingo-warm-oat/55">{u.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-mochingo-warm-oat">
                                                    {u.mobile_number || u.place ? (
                                                        <div className="space-y-0.5 whitespace-nowrap text-[13px]">
                                                            {u.mobile_number && <p className="flex items-center gap-1.5"><Phone size={11} className="text-mochingo-warm-oat/40" aria-hidden /> {u.mobile_number}</p>}
                                                            {u.place && <p className="flex items-center gap-1.5 text-mochingo-warm-oat/55"><MapPin size={11} className="text-mochingo-warm-oat/35" aria-hidden /> {u.place}</p>}
                                                        </div>
                                                    ) : <Dash />}
                                                </td>
                                                <td className="hidden px-4 py-3.5 text-[13px] text-mochingo-warm-oat xl:table-cell">
                                                    {u.business ? <span className="flex items-center gap-1.5"><Briefcase size={11} className="text-mochingo-warm-oat/40" aria-hidden /> {u.business}</span> : <Dash />}
                                                </td>
                                                <td className="px-4 py-3.5 text-center text-mochingo-warm-oat">
                                                    <span className={`text-sm font-bold tabular-nums ${u.qr_count === 0 ? 'text-mochingo-warm-oat/35' : ''}`}>{u.qr_count}</span>
                                                </td>
                                                <td className="px-4 py-3.5 text-center text-mochingo-warm-oat">
                                                    <FreeQrCount user={u} />
                                                    {u.free_qr_last_generated_at && (
                                                        <p className="mt-1 text-[11px] text-mochingo-warm-oat/45">{timeAgo(u.free_qr_last_generated_at)}</p>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-[13px] text-mochingo-warm-oat/65">{formatDate(u.created_at)}</td>
                                                <td className="pr-3 text-mochingo-warm-oat/30 transition-colors group-hover:text-mochingo-warm-oat">
                                                    <ChevronRight size={16} aria-hidden />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile cards */}
                            <ul className="space-y-2.5 md:hidden">
                                {users.map((u) => (
                                    <li key={u.id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedUserId(u.id)}
                                            className={`w-full rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition-colors active:bg-white/[0.08] ${focusRing}`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <UserAvatar user={u} size={44} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-bold">{u.name}</p>
                                                    <p className="truncate text-xs text-mochingo-warm-oat/55">{u.email}</p>
                                                </div>
                                                <ChevronRight size={16} className="shrink-0 text-mochingo-warm-oat/30" aria-hidden />
                                            </div>
                                            <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5 text-center">
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-mochingo-warm-oat/40">QRs</p>
                                                    <p className="mt-1 text-sm font-bold tabular-nums">{u.qr_count}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-mochingo-warm-oat/40">Free QRs</p>
                                                    <div className="mt-1"><FreeQrCount user={u} /></div>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-mochingo-warm-oat/40">Joined</p>
                                                    <p className="mt-1 text-xs font-semibold">{formatDate(u.created_at)}</p>
                                                </div>
                                            </div>
                                            {(u.signed_in_via_free_qr || u.place) && (
                                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                                    {u.signed_in_via_free_qr && <FreeQrLoginTag />}
                                                    {u.place && <span className="inline-flex items-center gap-1 text-xs text-mochingo-warm-oat/55"><MapPin size={11} aria-hidden /> {u.place}</span>}
                                                </div>
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ul>

                            {/* Pagination */}
                            {data && data.total_pages > 1 && (
                                <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                        className={`inline-flex h-11 items-center gap-1.5 rounded-full border border-white/15 px-5 text-sm font-bold text-mochingo-warm-oat transition-colors hover:border-mochingo-warm-oat/60 disabled:cursor-not-allowed disabled:opacity-35 ${focusRing}`}
                                    >
                                        <ChevronLeft size={15} aria-hidden /> Prev
                                    </button>
                                    <span className="text-sm text-mochingo-warm-oat/60">
                                        Page <strong className="font-bold text-mochingo-warm-oat">{data.page}</strong> of {data.total_pages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                                        disabled={page === data.total_pages}
                                        className={`inline-flex h-11 items-center gap-1.5 rounded-full bg-mochingo-warm-oat px-5 text-sm font-bold text-mochingo-rich-black transition-colors hover:bg-mochingo-warm-oat/90 disabled:cursor-not-allowed disabled:opacity-35 ${focusRing}`}
                                    >
                                        Next <ChevronRight size={15} aria-hidden />
                                    </button>
                                </nav>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}
