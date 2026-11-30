'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ExternalLink, Plus, Store } from 'lucide-react';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import { formatDate } from '@/lib/storeApi';
import type { StoreView } from '@/types/store.types';

/** Same key the /manage page uses to remember which store was open. */
const LAST_STORE_KEY = 'mochingo-last-store';

const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black';
const line = 'border-mochingo-oat-line';

function status(s: StoreView): { text: string; dot: string } {
    const { state, days_left } = s.lifecycle;
    if (state === 'active') return { text: days_left !== null && days_left <= 30 ? `Ends in ${days_left} day${days_left === 1 ? '' : 's'}` : `Active until ${formatDate(s.expires_at)}`, dot: days_left !== null && days_left <= 30 ? 'bg-amber-500' : 'bg-[#10b981]' };
    if (state === 'grace') return { text: 'Plan expired. Renew to keep editing', dot: 'bg-amber-500' };
    if (state === 'offline' || state === 'purge_due') return { text: 'Offline. Renew to bring it back', dot: 'bg-red-500' };
    if (state === 'suspended') return { text: 'Suspended', dot: 'bg-red-500' };
    return { text: 'Being set up', dot: 'bg-mochingo-rich-black/30' };
}

/** "My store" on the consumer dashboard: the person's catalogs, or an invitation to create the first one. */
export default function MyStores() {
    const { token, isAuthenticated } = useConsumerAuthStore();

    const { data: stores, isLoading, isError, refetch } = useQuery({
        queryKey: ['my-stores'],
        queryFn: async () => {
            const res = await api.get('/consumer/stores', { headers: { Authorization: `Bearer ${token}` } });
            return res.data.data.stores as StoreView[];
        },
        enabled: isAuthenticated && !!token,
    });

    const remember = (id: string) => {
        try {
            localStorage.setItem(LAST_STORE_KEY, id);
        } catch {
            /* storage blocked: /manage opens the first store */
        }
    };

    const count = stores?.length || 0;

    return (
        <section id="my-store" aria-labelledby="my-store-heading" className="mb-12 scroll-mt-24">
            <div className="mb-5 flex items-center justify-between gap-4">
                <h2 id="my-store-heading" className="text-[26px] md:text-3xl font-black tracking-tight">
                    {count > 1 ? 'My stores' : 'My store'}
                </h2>
                {count > 0 && (
                    <Link href="/get-a-store" className={`inline-flex items-center gap-1.5 rounded-lg text-[13px] font-bold hover:opacity-60 ${ring}`}>
                        <Plus size={15} aria-hidden /> New store
                    </Link>
                )}
            </div>

            {isLoading ? (
                <div className={`h-[118px] animate-pulse rounded-xl border ${line}`} role="status" aria-label="Loading your store" />
            ) : isError ? (
                <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-5 text-sm ${line}`} role="alert">
                    <span>We could not load your store.</span>
                    <button onClick={() => refetch()} className={`rounded-full border border-mochingo-rich-black px-4 py-2 text-[13px] font-bold ${ring}`}>
                        Try again
                    </button>
                </div>
            ) : count === 0 ? (
                <div className="flex flex-col gap-5 rounded-2xl bg-mochingo-rich-black p-6 text-mochingo-warm-oat sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <p className="text-lg font-black tracking-tight">Put your shop’s catalog behind a QR code</p>
                        <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-mochingo-warm-oat/70">Customers scan and see what is in stock and what it costs. You update everything from your phone.</p>
                    </div>
                    <Link href="/get-a-store" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-mochingo-warm-oat px-6 text-sm font-bold text-mochingo-rich-black hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black">
                        Create store <ArrowRight size={16} aria-hidden />
                    </Link>
                </div>
            ) : (
                <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {stores!.map((s) => {
                        const st = status(s);
                        return (
                            <li key={s.id} className={`flex flex-col rounded-xl border p-5 transition-colors hover:bg-white/40 ${line}`}>
                                <div className="flex items-start gap-4">
                                    <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-mochingo-rich-black/5">
                                        {s.logo ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={s.logo.thumb} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            <Store size={20} aria-hidden />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1 pt-0.5">
                                        <h3 className="truncate text-base font-bold leading-tight">{s.name}</h3>
                                        <p className="mt-1 flex items-center gap-1.5 text-[12px] opacity-70">
                                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`} aria-hidden />
                                            <span className="truncate">{st.text}</span>
                                        </p>
                                    </div>
                                </div>
                                <p className="mt-4 text-[13px] opacity-60">
                                    {s.plan_name || 'No plan yet'}
                                    {s.usage && ` · ${s.usage.max_products} of ${s.limits.max_products} products`}
                                </p>
                                <div className={`mt-4 flex items-center gap-3 border-t pt-4 ${line}`}>
                                    <Link href="/manage" onClick={() => remember(s.id)} className={`inline-flex h-10 items-center gap-2 rounded-full bg-mochingo-rich-black px-5 text-[13px] font-bold text-mochingo-warm-oat hover:opacity-90 ${ring}`}>
                                        Manage store <ArrowRight size={14} aria-hidden />
                                    </Link>
                                    {s.lifecycle.public_visible && (
                                        <a href={`/s/${s.slug}`} target="_blank" rel="noreferrer" className={`inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-[13px] font-bold hover:opacity-60 ${ring}`}>
                                            View <ExternalLink size={14} aria-hidden />
                                        </a>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
