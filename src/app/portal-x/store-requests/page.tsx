'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Phone, Mail } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { StoreRequestRow } from '@/types/store.types';
import { formatDate, formatMoney, friendlyError } from '@/lib/storeApi';
import { Btn, Empty, Field, Sheet, Spinner, focusRing, textareaCls, useFlash } from '@/components/store/kit';
import StoreSetupSheet from '@/components/store/StoreSetupSheet';

type Filter = 'pending' | 'approved' | 'rejected';

export default function StoreRequestsPage() {
    const router = useRouter();
    const [filter, setFilter] = useState<Filter>('pending');
    const [rows, setRows] = useState<StoreRequestRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [active, setActive] = useState<StoreRequestRow | null>(null);
    const [mode, setMode] = useState<'approve' | 'reject'>('approve');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const { show, node } = useFlash();

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setRows((await api.get('/admin/stores/requests', { params: { status: filter } })).data.data.requests);
        } catch (err) {
            show(friendlyError(err, 'Could not load requests.'), 'bad');
        } finally {
            setLoading(false);
        }
    }, [filter, show]);
    useEffect(() => { load(); }, [load]);

    const open = (r: StoreRequestRow, m: 'approve' | 'reject') => {
        setActive(r);
        setMode(m);
        setNote('');
    };

    const reject = async () => {
        if (!active) return;
        setBusy(true);
        try {
            await api.post(`/admin/stores/requests/${active.id}/reject`, { note });
            show('Request rejected');
            setActive(null);
            await load();
        } catch (err) {
            show(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mx-auto max-w-4xl pb-16">
            <Link href="/portal-x/stores" className={cn('mb-4 inline-flex h-10 items-center gap-2 rounded-full pr-3 text-sm font-semibold text-mochingo-warm-oat/70 hover:text-mochingo-warm-oat', focusRing)}><ArrowLeft className="h-4 w-4" aria-hidden /> All stores</Link>
            <h1 className="text-3xl font-bold text-mochingo-warm-oat">Requests</h1>
            <p className="mb-6 mt-1 text-sm text-mochingo-warm-oat/55">People who chose a plan. Confirm their payment on WhatsApp, then create the store.</p>

            <div className="mb-5 flex gap-2" role="group" aria-label="Request status">
                {(['pending', 'approved', 'rejected'] as Filter[]).map((f) => (
                    <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cn('h-10 rounded-full border px-5 text-sm font-semibold capitalize', focusRing, filter === f ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/12 text-mochingo-warm-oat/75')}>{f}</button>
                ))}
            </div>

            {loading ? <Spinner /> : rows.length === 0 ? <Empty title={`No ${filter} requests`} body="New requests appear here as soon as someone submits the plan form." /> : (
                <ul className="space-y-3">
                    {rows.map((r) => (
                        <li key={r.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                                <h2 className="text-lg font-bold text-mochingo-warm-oat">{r.business_name}</h2>
                                <span className="text-xs text-mochingo-warm-oat/45">#{r.short_id} · {formatDate(r.created_at)}</span>
                            </div>
                            <p className="mt-1 text-sm text-mochingo-warm-oat/75">{r.plan_name}{r.addon_names.length > 0 && ` + ${r.addon_names.join(', ')}`} · <strong className="text-mochingo-warm-oat">{formatMoney(r.total_amount, r.currency)}</strong></p>
                            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-mochingo-warm-oat/60">
                                {r.phone && <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1.5 hover:text-mochingo-warm-oat"><Phone className="h-3.5 w-3.5" aria-hidden /> {r.phone}</a>}
                                {r.email && <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" aria-hidden /> {r.email}</span>}
                            </div>
                            {r.message && <p className="mt-2 text-sm italic text-mochingo-warm-oat/60">“{r.message}”</p>}
                            {r.admin_note && <p className="mt-2 text-xs text-mochingo-warm-oat/50">Note: {r.admin_note}</p>}
                            {r.status === 'pending' && (
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <Btn size="sm" onClick={() => open(r, 'approve')}>Approve and create store</Btn>
                                    <Btn size="sm" variant="ghost" onClick={() => open(r, 'reject')}>Reject</Btn>
                                </div>
                            )}
                            {r.status === 'approved' && r.store_id && <Link href={`/portal-x/stores/${r.store_id}`} className="mt-3 inline-block text-sm font-semibold text-mochingo-warm-oat underline">Open store</Link>}
                        </li>
                    ))}
                </ul>
            )}

            <StoreSetupSheet open={Boolean(active) && mode === 'approve'} request={active} onClose={() => setActive(null)} onDone={(id) => router.push(`/portal-x/stores/${id}`)} flash={show} />

            <Sheet open={Boolean(active) && mode === 'reject'} onClose={() => !busy && setActive(null)} title="Reject request" footer={<div className="flex justify-end"><Btn busy={busy} variant="danger" onClick={reject}>Reject request</Btn></div>}>
                <Field label="Note" hint="Only you can see this."><textarea className={textareaCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </Sheet>
            {node}
        </div>
    );
}
