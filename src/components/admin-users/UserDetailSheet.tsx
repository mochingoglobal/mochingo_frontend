'use client';

import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
    ArrowDownUp, Briefcase, Calendar, Check, Copy, ExternalLink, Loader2,
    LogIn, Mail, MapPin, Phone, QrCode, X,
} from 'lucide-react';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import UserAvatar from './UserAvatar';
import { formatDate, timeAgo } from './types';
import type { FreeQrListResponse, UserDetailResponse, UserQR } from './types';

// Theme: black surfaces, off-white text; off-white fills are the only accent.

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

const iconButton =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-mochingo-warm-oat/70 transition-colors hover:border-mochingo-warm-oat/60 hover:text-mochingo-warm-oat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat';

// ─── Small pieces ────────────────────────────────────────────────────────────

function CopyButton({ text, label }: { text: string; label: string }) {
    const [copied, setCopied] = useState(false);
    const onClick = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
        } catch {
            /* clipboard blocked: nothing to do */
        }
    };
    return (
        <button type="button" onClick={onClick} aria-label={copied ? 'Copied' : label} title={copied ? 'Copied' : label} className={iconButton}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
    );
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
    return (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-mochingo-warm-oat/45">{label}</p>
            <p className="mt-1.5 text-xl font-black leading-tight tracking-tight sm:text-2xl">{value}</p>
            {sub && <p className="mt-1.5 truncate text-xs text-mochingo-warm-oat/50">{sub}</p>}
        </div>
    );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
    return (
        <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-mochingo-warm-oat/45">
                {icon} {label}
            </dt>
            <dd className={`mt-1 truncate text-sm ${value ? 'font-semibold' : 'text-mochingo-warm-oat/30'}`}>{value ?? '—'}</dd>
        </div>
    );
}

const EmptyState = ({ title, hint }: { title: string; hint?: string }) => (
    <div className="rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
        <QrCode className="mx-auto mb-3 h-7 w-7 text-mochingo-warm-oat/25" aria-hidden />
        <p className="text-sm font-semibold">{title}</p>
        {hint && <p className="mt-1 text-xs text-mochingo-warm-oat/50">{hint}</p>}
    </div>
);

// ─── Free QR links tab ───────────────────────────────────────────────────────

function FreeQrLinks({ userId, enabled, viaFreeQr }: { userId: string; enabled: boolean; viaFreeQr: boolean }) {
    const [order, setOrder] = useState<'desc' | 'asc'>('desc');
    const q = useInfiniteQuery({
        queryKey: ['admin-user-free-qr', userId, order],
        initialPageParam: 1,
        enabled,
        queryFn: async ({ pageParam }) => {
            const res = await api.get<{ data: FreeQrListResponse }>(
                `/admin/free-qr/generations?user_id=${userId}&page=${pageParam}&limit=20&order=${order}`
            );
            return res.data.data;
        },
        getNextPageParam: (last) => (last.page * last.limit < last.total ? last.page + 1 : undefined),
        staleTime: 15_000,
    });

    const items = q.data?.pages.flatMap((p) => p.items) ?? [];
    const total = q.data?.pages[0]?.total ?? 0;

    if (q.isLoading) {
        return (
            <div className="space-y-2" aria-busy>
                {[0, 1, 2].map((i) => (
                    <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-white/[0.06]" />
                ))}
            </div>
        );
    }
    if (q.isError) return <EmptyState title="Could not load free QR links" hint="Please refresh and try again." />;
    if (total === 0) {
        return (
            <EmptyState
                title={viaFreeQr ? 'Signed in via Free QR, but no QR generated yet' : 'No free QRs generated yet'}
                hint="Links appear here as soon as this user generates one."
            />
        );
    }

    return (
        <div>
            <div className="mb-3 flex items-center justify-between">
                <p className="text-xs text-mochingo-warm-oat/55">
                    Showing {items.length} of {total}
                </p>
                <button
                    type="button"
                    onClick={() => setOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold transition-colors hover:border-mochingo-warm-oat/60"
                >
                    <ArrowDownUp size={12} aria-hidden />
                    {order === 'desc' ? 'Newest first' : 'Oldest first'}
                </button>
            </div>

            <ul className="space-y-2">
                {items.map((g, i) => (
                    <li key={g.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                        <div className="flex items-start gap-3">
                            <span className="mt-0.5 w-8 shrink-0 text-xs font-bold tabular-nums text-mochingo-warm-oat/35">
                                #{order === 'desc' ? total - i : i + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                                <a
                                    href={g.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block truncate text-sm font-semibold underline-offset-4 hover:underline"
                                    title={g.url}
                                >
                                    {g.url}
                                </a>
                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-mochingo-warm-oat/55">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar size={12} aria-hidden /> {formatDateTime(g.created_at)} · {timeAgo(g.created_at)}
                                    </span>
                                    <span className="rounded-full bg-white/10 px-2 py-0.5 font-semibold capitalize text-mochingo-warm-oat/75">
                                        {g.pattern}
                                    </span>
                                    <span className="inline-flex items-center gap-1" aria-label={`Colours ${g.foreground} on ${g.background}`}>
                                        <span title={g.foreground} className="h-3.5 w-3.5 rounded-[5px] border border-white/30" style={{ background: g.foreground }} />
                                        <span title={g.background} className="h-3.5 w-3.5 rounded-[5px] border border-white/30" style={{ background: g.background }} />
                                    </span>
                                </div>
                            </div>
                            <div className="flex shrink-0 gap-1.5">
                                <CopyButton text={g.url} label="Copy link" />
                                <a href={g.url} target="_blank" rel="noopener noreferrer" aria-label="Open link" title="Open link" className={iconButton}>
                                    <ExternalLink size={14} />
                                </a>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>

            {q.hasNextPage && (
                <button
                    type="button"
                    onClick={() => q.fetchNextPage()}
                    disabled={q.isFetchingNextPage}
                    className="mx-auto mt-4 flex h-11 items-center gap-2 rounded-full bg-mochingo-warm-oat px-6 text-sm font-bold text-mochingo-rich-black transition-colors hover:bg-mochingo-warm-oat/90 disabled:opacity-60"
                >
                    {q.isFetchingNextPage && <Loader2 size={14} className="animate-spin" aria-hidden />}
                    Show more ({total - items.length} left)
                </button>
            )}
        </div>
    );
}

// ─── Assigned (dynamic) QRs tab ──────────────────────────────────────────────

const statusStyles: Record<UserQR['status'], string> = {
    assigned: 'bg-mochingo-warm-oat text-mochingo-rich-black border-mochingo-warm-oat',
    unassigned: 'bg-transparent text-mochingo-warm-oat/75 border-mochingo-warm-oat/30',
    disabled: 'bg-transparent text-mochingo-warm-oat/40 border-mochingo-warm-oat/15 line-through',
};

function AssignedQrs({ qrs }: { qrs: UserQR[] }) {
    if (qrs.length === 0) return <EmptyState title="No QR codes assigned" hint="QR codes this user claims or is assigned show up here." />;
    return (
        <ul className="space-y-2">
            {qrs.map((qr) => (
                <li key={qr.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mochingo-warm-oat text-mochingo-rich-black">
                        <QrCode size={17} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold">{qr.label}</p>
                            <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider ${statusStyles[qr.status]}`}>
                                {qr.status}
                            </span>
                        </div>
                        {qr.manual_redirect_url && (
                            <a
                                href={qr.manual_redirect_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 block truncate text-xs text-mochingo-warm-oat/60 underline-offset-4 hover:underline"
                            >
                                {qr.manual_redirect_url}
                            </a>
                        )}
                        <p className="mt-1 text-xs text-mochingo-warm-oat/45">
                            {qr.batch_label ? `${qr.batch_label} · ` : ''}
                            {qr.assigned_at ? `Assigned ${formatDateTime(qr.assigned_at)}` : 'Not assigned yet'}
                        </p>
                    </div>
                    <a href={qr.qr_url} target="_blank" rel="noopener noreferrer" aria-label="Open QR URL" title="Open QR URL" className={iconButton}>
                        <ExternalLink size={14} />
                    </a>
                </li>
            ))}
        </ul>
    );
}

// ─── The sheet ───────────────────────────────────────────────────────────────

export default function UserDetailSheet({ userId, onClose }: { userId: string; onClose: () => void }) {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['admin-user-detail', userId],
        queryFn: async () => {
            const res = await api.get<{ data: UserDetailResponse }>(`/admin/users/${userId}`);
            return res.data.data;
        },
        staleTime: 30_000,
    });
    const [tab, setTab] = useState<'free' | 'assigned' | null>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    // Modal behaviour: scroll lock, Esc to close, Tab focus trap, restore focus on close.
    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
                return;
            }
            if (e.key !== 'Tab' || !panelRef.current) return;
            const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            previouslyFocused?.focus?.();
        };
    }, [onClose]);

    const u = data?.user;
    const qrs = data?.qrs ?? [];
    // Open on whichever tab has content: free QRs first, unless there are none but assigned QRs exist.
    const activeTab = tab ?? (u && u.free_qr_count === 0 && qrs.length > 0 ? 'assigned' : 'free');

    const tabs: { id: 'free' | 'assigned'; label: string; count: number }[] = [
        { id: 'free', label: 'Free QR links', count: u?.free_qr_count ?? 0 },
        { id: 'assigned', label: 'Assigned QRs', count: qrs.length },
    ];

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md sm:items-center sm:p-6"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-sheet-title"
                className="mg-fade-up relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[#0B0B0B] text-mochingo-warm-oat shadow-[0_40px_120px_-20px_rgba(0,0,0,1)] sm:max-h-[88vh] sm:max-w-2xl sm:rounded-[28px]"
            >
                {/* Header */}
                <div className="relative shrink-0 border-b border-white/10 px-5 pb-5 pt-6 sm:px-8 sm:pt-8">
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-mochingo-warm-oat/60 transition-colors hover:bg-white/10 hover:text-mochingo-warm-oat sm:right-6 sm:top-6"
                    >
                        <X size={20} />
                    </button>

                    {isLoading ? (
                        <div className="flex items-center gap-4" aria-busy>
                            <div className="h-16 w-16 animate-pulse rounded-full bg-white/10" />
                            <div className="space-y-2">
                                <div className="h-5 w-40 animate-pulse rounded bg-white/10" />
                                <div className="h-4 w-56 animate-pulse rounded bg-white/[0.07]" />
                            </div>
                        </div>
                    ) : u ? (
                        <div className="flex items-start gap-4 pr-10">
                            <UserAvatar user={u} size={64} />
                            <div className="min-w-0">
                                <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-mochingo-warm-oat/45">User</p>
                                <h2 id="user-sheet-title" className="truncate text-2xl font-black tracking-tight sm:text-3xl">
                                    {u.name}
                                </h2>
                                <div className="mt-1.5 flex items-center gap-2 text-sm text-mochingo-warm-oat/60">
                                    <Mail size={14} className="shrink-0" aria-hidden />
                                    <span className="truncate">{u.email}</span>
                                    <CopyButton text={u.email} label="Copy email" />
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {u.signed_in_via_free_qr && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-mochingo-warm-oat px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-mochingo-rich-black">
                                            <LogIn size={11} aria-hidden /> Free QR login
                                        </span>
                                    )}
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-mochingo-warm-oat/70">
                                        <Calendar size={11} aria-hidden /> Joined {formatDate(u.created_at)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <h2 id="user-sheet-title" className="text-xl font-black">User</h2>
                    )}
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 sm:px-8">
                    {isError || (!isLoading && !u) ? (
                        <EmptyState title="User not found" hint="They may have been removed." />
                    ) : isLoading || !u ? (
                        <div className="space-y-3" aria-busy>
                            <div className="grid grid-cols-3 gap-2">
                                {[0, 1, 2].map((i) => (
                                    <div key={i} className="h-[84px] animate-pulse rounded-2xl bg-white/[0.06]" />
                                ))}
                            </div>
                            <div className="h-32 animate-pulse rounded-2xl bg-white/[0.05]" />
                        </div>
                    ) : (
                        <div className="space-y-7">
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                <Stat label="Free QRs" value={u.free_qr_count} sub={u.free_qr_count > 0 ? 'generated' : 'none yet'} />
                                <Stat label="Assigned" value={qrs.length} sub="QR codes" />
                                <Stat label="Last free QR" value={u.free_qr_last_generated_at ? timeAgo(u.free_qr_last_generated_at) : '—'} sub={u.free_qr_last_generated_at ? formatDate(u.free_qr_last_generated_at) : 'never'} />
                            </div>

                            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                                <Field icon={<Phone size={12} aria-hidden />} label="Mobile" value={u.mobile_number} />
                                <Field icon={<MapPin size={12} aria-hidden />} label="Place" value={u.place} />
                                <Field icon={<Briefcase size={12} aria-hidden />} label="Business" value={u.business} />
                                <Field icon={<LogIn size={12} aria-hidden />} label="Signed up via" value={u.signup_source === 'free_qr' ? 'Free QR generator' : u.signup_source ? 'Website' : null} />
                            </dl>

                            <section>
                                <div role="tablist" aria-label="User QR codes" className="mb-4 inline-flex rounded-full bg-white/[0.07] p-1">
                                    {tabs.map((t) => (
                                        <button
                                            key={t.id}
                                            id={`tab-${t.id}`}
                                            role="tab"
                                            aria-selected={activeTab === t.id}
                                            aria-controls={`panel-${t.id}`}
                                            onClick={() => setTab(t.id)}
                                            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                                                activeTab === t.id
                                                    ? 'bg-mochingo-warm-oat text-mochingo-rich-black'
                                                    : 'text-mochingo-warm-oat/65 hover:text-mochingo-warm-oat'
                                            }`}
                                        >
                                            {t.label}
                                            <span className={`rounded-full px-1.5 text-[11px] font-bold ${activeTab === t.id ? 'bg-black/15' : 'bg-white/10'}`}>
                                                {t.count}
                                            </span>
                                        </button>
                                    ))}
                                </div>

                                <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
                                    {activeTab === 'free' ? (
                                        <FreeQrLinks userId={u.id} enabled viaFreeQr={u.signed_in_via_free_qr} />
                                    ) : (
                                        <AssignedQrs qrs={qrs} />
                                    )}
                                </div>
                            </section>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
