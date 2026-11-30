'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { StoreView } from '@/types/store.types';
import { friendlyError } from '@/lib/storeApi';
import { Btn, Empty, Spinner, focusRing, inputCls, useFlash } from '@/components/store/kit';
import StoreSetupSheet from '@/components/store/StoreSetupSheet';
import { StateBadge, expiryText } from '@/components/store/admin-bits';

type Row = StoreView & { owner: { name: string; email: string } | null };
interface Stats { all: number; active: number; expiring: number; expired: number; draft: number; pending_requests: number }

const FILTERS: { id: string; label: string; stat?: keyof Stats }[] = [
    { id: 'all', label: 'All', stat: 'all' },
    { id: 'active', label: 'Active', stat: 'active' },
    { id: 'expiring', label: 'Expiring soon', stat: 'expiring' },
    { id: 'expired', label: 'Expired', stat: 'expired' },
    { id: 'draft', label: 'Not started', stat: 'draft' },
    { id: 'suspended', label: 'Suspended' },
    { id: 'no_owner', label: 'No owner' },
];

export default function AdminStoresPage() {
    const router = useRouter();
    const [rows, setRows] = useState<Row[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const { show, node } = useFlash();

    const load = useCallback(async () => {
        try {
            const [list, st] = await Promise.all([
                api.get('/admin/stores', { params: { filter: filter === 'all' ? undefined : filter, search: search || undefined, limit: 50 } }),
                api.get('/admin/stores/stats'),
            ]);
            setRows(list.data.data.stores);
            setStats(st.data.data);
        } catch (err) {
            show(friendlyError(err, 'Could not load stores.'), 'bad');
        } finally {
            setLoading(false);
        }
    }, [filter, search, show]);

    useEffect(() => {
        const t = setTimeout(load, search ? 250 : 0);
        return () => clearTimeout(t);
    }, [load, search]);

    return (
        <div className="mx-auto max-w-6xl pb-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-mochingo-warm-oat">Stores</h1>
                    <p className="mt-1 text-sm text-mochingo-warm-oat/55">Catalogs for your business customers.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href="/portal-x/store-requests" className={cn('relative inline-flex h-11 items-center rounded-full border border-white/15 px-5 text-sm font-semibold text-mochingo-warm-oat hover:bg-white/[0.05]', focusRing)}>
                        Requests
                        {!!stats?.pending_requests && <span className="ml-2 rounded-full bg-mochingo-warm-oat px-2 py-0.5 text-xs font-bold text-mochingo-rich-black">{stats.pending_requests}</span>}
                    </Link>
                    <Link href="/portal-x/store-plans" className={cn('inline-flex h-11 items-center rounded-full border border-white/15 px-5 text-sm font-semibold text-mochingo-warm-oat hover:bg-white/[0.05]', focusRing)}>
                        Plans
                    </Link>
                    <Btn onClick={() => setCreating(true)}>
                        <Plus className="h-4 w-4" aria-hidden /> New store
                    </Btn>
                </div>
            </div>

            <div className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Filter stores">
                {FILTERS.map((f) => (
                    <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className={cn('flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold', focusRing, filter === f.id ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/12 text-mochingo-warm-oat/75')}>
                        {f.label}
                        {f.stat && stats && <span className={cn('rounded-full px-1.5 text-xs tabular-nums', filter === f.id ? 'bg-black/10' : 'bg-white/10')}>{stats[f.stat]}</span>}
                    </button>
                ))}
            </div>

            <div className="relative mb-5">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mochingo-warm-oat/40" aria-hidden />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by store name, link or owner email" aria-label="Search stores" className={cn(inputCls, 'h-12 rounded-full pl-11')} />
            </div>

            {loading ? (
                <Spinner />
            ) : rows.length === 0 ? (
                <Empty title="No stores here" body={filter === 'all' && !search ? 'Create the first store, or approve a purchase request.' : 'Nothing matches this filter.'} action={filter === 'all' && !search ? <Btn onClick={() => setCreating(true)}>New store</Btn> : undefined} />
            ) : (
                <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                    {rows.map((s) => (
                        <li key={s.id}>
                            <Link href={`/portal-x/stores/${s.id}`} className={cn('flex h-full items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-mochingo-warm-oat/40 hover:bg-white/[0.05]', focusRing)}>
                                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mochingo-warm-oat text-xl font-bold text-mochingo-rich-black">
                                    {s.logo ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={s.logo.thumb} alt="" className="h-full w-full object-cover" />
                                    ) : (
                                        s.name[0]
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <span className="truncate text-[16px] font-bold text-mochingo-warm-oat">{s.name}</span>
                                        <StateBadge state={s.lifecycle.state} />
                                    </span>
                                    <span className="mt-1 block truncate text-[13px] text-mochingo-warm-oat/60">
                                        {s.plan_name || 'No plan'} · {expiryText(s)}
                                    </span>
                                    <span className="mt-0.5 block truncate text-xs text-mochingo-warm-oat/45">
                                        {s.owner ? s.owner.email : s.invited_email ? `Invited: ${s.invited_email}` : 'No owner yet'}
                                        {s.usage && ` · ${s.usage.max_products}/${s.limits.max_products} products`}
                                    </span>
                                </span>
                                <ChevronRight className="h-5 w-5 shrink-0 text-mochingo-warm-oat/40" aria-hidden />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <StoreSetupSheet open={creating} onClose={() => setCreating(false)} onDone={(id) => router.push(`/portal-x/stores/${id}`)} flash={show} />
            {node}
        </div>
    );
}
