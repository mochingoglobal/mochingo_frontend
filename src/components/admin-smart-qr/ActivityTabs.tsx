'use client';

/** Overview, orders and the audit log. */
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { formatDateTime, inr, slotText } from '@/lib/smartQrApi';
import { Field, Message, Pager, State, adminSmart, card, chip, danger, input, muted, row, secondary, useAction } from './shared';

export function OverviewTab() {
    const stats = useQuery({ queryKey: ['admin-smart', 'stats'], queryFn: adminSmart.stats });
    const action = useAction();
    const [confirm, setConfirm] = useState('');
    const s = stats.data;
    return (
        <div className="space-y-5">
            <State query={stats} />
            {s && (
                <>
                    {s.orders_needing_attention > 0 && (
                        <Message value={{ ok: false, text: `${s.orders_needing_attention} paid order(s) could not be applied to a plan. Open Orders to check them.` }} />
                    )}
                    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {([
                            ['Online revenue', inr(s.revenue_online)], ['Offline revenue', inr(s.revenue_offline)],
                            ['Paid orders', s.orders_paid], ['Active plans', s.active_plans],
                            ['Expiring in 7 days', s.expiring_7_days], ['Expired plans', s.expired_plans],
                            ['Smart QR codes', s.smart_qrs], ['Scans counted', s.scans_counted],
                        ] as const).map(([label, value]) => (
                            <div key={label} className={row}>
                                <dt className={`text-xs ${muted}`}>{label}</dt>
                                <dd className="mt-1 text-2xl font-black">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </>
            )}
            <section className={card}>
                <h2 className="text-lg font-black">Clear all scan data</h2>
                <p className={`mt-1 text-sm ${muted}`}>Resets every Smart QR counter and removes all scan timestamps, for every customer. It cannot be undone. To clear one QR or one customer, use Customers.</p>
                <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={async (e) => {
                    e.preventDefault();
                    if (await action.run(() => adminSmart.clearScans({ scope: 'all', mode: 'all', confirm }), 'All scan data cleared.')) setConfirm('');
                }}>
                    <div className="w-56"><Field label="Type CLEAR to confirm"><input className={input} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field></div>
                    <button type="submit" className={danger} disabled={confirm !== 'CLEAR' || action.busy}>Clear everything</button>
                </form>
                <div className="mt-3"><Message value={action.message} /></div>
            </section>
        </div>
    );
}

export function OrdersTab() {
    const [status, setStatus] = useState('all');
    const [source, setSource] = useState('all');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const action = useAction();
    const orders = useQuery({ queryKey: ['admin-smart', 'orders', status, source, q, page], queryFn: () => adminSmart.orders({ status, source, q, page, limit: 20 }) });

    return (
        <section className={`${card} space-y-4`}>
            <h2 className="text-lg font-black">Orders</h2>
            <div className="flex flex-wrap gap-2">
                {['all', 'paid', 'pending', 'cancelled'].map((v) => <button key={v} type="button" className={`${chip(status === v)} capitalize`} onClick={() => { setStatus(v); setPage(1); }}>{v}</button>)}
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
                <input type="search" className={input} aria-label="Search orders" placeholder="Order number, customer name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
                <select className={input} aria-label="Where the order came from" value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }}>
                    <option value="all">Online and offline</option><option value="online">Online</option><option value="admin">Offline (admin)</option>
                </select>
            </div>
            <Message value={action.message} />
            <State query={orders} />
            {orders.data?.items.length === 0 && <p className={`py-6 text-center text-sm ${muted}`}>No orders found.</p>}
            <ul className="space-y-3">
                {orders.data?.items.map((o) => (
                    <li key={o.id} className={`${row} flex flex-wrap items-center gap-3`}>
                        <div className="min-w-0 flex-1 basis-60">
                            <p className="font-bold">{o.order_no} <span className={`font-normal capitalize ${muted}`}>{o.kind} · {o.source === 'admin' ? 'offline' : 'online'} · {o.status}</span></p>
                            <p className={`truncate text-sm ${muted}`}>{o.customer?.email} · {slotText(o.slots)} · {o.term.label}</p>
                            <p className={`text-xs ${muted}`}>{formatDateTime(o.created_at)}{o.payment_mode && ` · paid by ${o.payment_mode.replace('_', ' ')}`}{o.coupon_code && ` · ${o.coupon_code}`}{o.note && ` · ${o.note}`}</p>
                            {o.fulfilment_error && <p className="text-sm text-red-300">Not applied: {o.fulfilment_error}</p>}
                        </div>
                        <strong>{inr(o.amounts.total)}</strong>
                        <Link href={`/portal-x/smart-qr/orders/${o.id}`} className={secondary}>Invoice</Link>
                        {(o.status === 'pending' || (o.status === 'paid' && o.kind === 'new')) && (
                            <button type="button" className={danger} disabled={action.busy}
                                onClick={() => window.confirm(o.status === 'paid' ? `Cancel ${o.order_no}? Its plan and QR codes will stop working. No money is refunded automatically.` : `Cancel unpaid order ${o.order_no}?`)
                                    && action.run(() => adminSmart.cancelOrder(o.id), 'Order cancelled.')}>
                                Cancel
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {orders.data && <Pager {...orders.data} onPage={setPage} />}
        </section>
    );
}

export function AuditTab() {
    const [page, setPage] = useState(1);
    const audit = useQuery({ queryKey: ['admin-smart', 'audit', page], queryFn: () => adminSmart.audit(page) });
    return (
        <section className={`${card} space-y-4`}>
            <h2 className="text-lg font-black">Admin activity</h2>
            <State query={audit} />
            {audit.data?.items.length === 0 && <p className={`py-6 text-center text-sm ${muted}`}>Nothing yet.</p>}
            <ul className="space-y-2">
                {audit.data?.items.map((a) => (
                    <li key={a.id} className={`${row} text-sm`}>
                        <p className="font-semibold">{a.summary}</p>
                        <p className={`text-xs ${muted}`}>{a.admin_name} · {formatDateTime(a.created_at)}</p>
                    </li>
                ))}
            </ul>
            {audit.data && <Pager {...audit.data} onPage={setPage} />}
        </section>
    );
}
