'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Plus } from 'lucide-react';
import MyQrCodes from '@/components/smart-qr/MyQrCodes';
import { ErrorNote, Loading, RequireCustomer, SmartShell, btnDark, btnLine, panel } from '@/components/smart-qr/ui';
import { errorText, formatDate, inr, slotText, smartApi } from '@/lib/smartQrApi';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';

export default function SmartDashboardPage() {
    return (
        <SmartShell back={{ fallback: '/profile?tab=qr-codes', fixed: true, label: 'Back to profile' }}>
            <RequireCustomer title="Sign in to see your Smart QRs">
                <Dashboard />
            </RequireCustomer>
        </SmartShell>
    );
}

const STATUS_WORDS = { pending: 'Not paid yet', paid: 'Paid', cancelled: 'Cancelled', failed: 'Failed' } as const;

function Dashboard() {
    const user = useConsumerAuthStore((s) => s.user);
    const [tab, setTab] = useState<'qrs' | 'orders'>('qrs');
    const orders = useQuery({ queryKey: ['smart-orders', user?.id], queryFn: smartApi.orders, enabled: tab === 'orders', staleTime: 0 });

    return (
        <>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-black tracking-tighter sm:text-5xl">My Smart QRs</h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-mochingo-rich-black/65">
                        Your plan, your QR codes and your orders, all in one place.
                    </p>
                </div>
                <Link href="/smart-qr" className={btnDark}><Plus size={16} aria-hidden /> Buy more QR codes</Link>
            </div>

            <div role="tablist" aria-label="Sections" className="mt-7 inline-flex gap-1 rounded-full border border-mochingo-rich-black/20 bg-white/40 p-1">
                {([['qrs', 'My QR codes'], ['orders', 'Orders and invoices']] as const).map(([key, label]) => (
                    <button
                        key={key}
                        role="tab"
                        aria-selected={tab === key}
                        onClick={() => setTab(key)}
                        className={`min-h-[44px] rounded-full px-5 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-mochingo-rich-black ${tab === key ? 'bg-mochingo-rich-black text-mochingo-warm-oat' : 'hover:bg-mochingo-rich-black/5'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div className="mt-7">
                {tab === 'qrs' && <MyQrCodes />}

                {tab === 'orders' && (
                    orders.isPending ? <Loading /> : orders.isError ? <ErrorNote>{errorText(orders.error)}</ErrorNote> : orders.data.length === 0 ? (
                        <div className={`${panel} text-center`}>
                            <p className="text-lg font-black">No orders yet</p>
                            <p className="mt-1 text-sm text-mochingo-rich-black/65">When you buy a plan, it shows up here with its invoice.</p>
                            <Link href="/smart-qr" className={`mt-4 ${btnLine}`}>See Smart QR plans</Link>
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {orders.data.map((o) => (
                                <li key={o.id}>
                                    <Link href={o.status === 'pending' ? `/smart-qr/pay/${o.id}` : `/smart-qr/orders/${o.id}`} className="flex items-center gap-3 rounded-2xl border border-mochingo-rich-black/15 bg-white/50 p-4 transition-colors hover:border-mochingo-rich-black">
                                        <div className="min-w-0 flex-1">
                                            <p className="font-bold">{o.kind === 'new' ? 'New plan' : o.kind === 'renew' ? 'Renewal' : 'Scan counting upgrade'} · {o.order_no}</p>
                                            <p className="text-sm text-mochingo-rich-black/60">{formatDate(o.created_at)} · {slotText(o.slots)} · {o.term.label}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-black">{inr(o.amounts.total)}</p>
                                            <p className={`text-xs font-semibold ${o.status === 'pending' ? 'text-amber-800' : 'text-mochingo-rich-black/60'}`}>{STATUS_WORDS[o.status]}{o.status === 'pending' ? ', tap to pay' : ''}</p>
                                        </div>
                                        <ChevronRight size={18} aria-hidden />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )
                )}
            </div>
        </>
    );
}
