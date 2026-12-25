'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Palette, Plus, RefreshCw, Search } from 'lucide-react';
import api from '@/lib/api';
import { cardApiError, cardStudioAdminApi as admin } from '@/lib/cardStudioApi';
import type { AdminEvent, AdminSubscription, AdminTemplate } from '@/types/card-studio.types';

const TABS = ['Templates', 'Subscriptions', 'Orders', 'Audit trail'] as const;
type Tab = (typeof TABS)[number];

const STATUS_STYLE: Record<string, string> = {
    active: 'bg-emerald-500/15 text-emerald-300',
    scheduled: 'bg-sky-500/15 text-sky-300',
    expired: 'bg-amber-500/15 text-amber-300',
    revoked: 'bg-red-500/15 text-red-300',
    paid: 'bg-emerald-500/15 text-emerald-300',
    pending: 'bg-amber-500/15 text-amber-300',
    cancelled: 'bg-slate-500/20 text-slate-300',
};
const Pill = ({ value }: { value: string }) => (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLE[value] ?? 'bg-slate-500/20 text-slate-300'}`}>{value}</span>
);
const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const input = 'bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 w-full';
const btn = 'px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-600 hover:bg-slate-700 disabled:opacity-50';

export default function CardTemplatesPage() {
    const [tab, setTab] = useState<Tab>('Templates');
    return (
        <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-6 text-slate-100">
            <div className="flex items-center gap-3">
                <Palette className="text-violet-400" />
                <div>
                    <h1 className="text-2xl font-bold">Card templates</h1>
                    <p className="text-sm text-slate-400">Yearly template prices, customer subscriptions, manual access and the audit trail.</p>
                </div>
            </div>
            <div className="flex gap-2 border-b border-slate-700">
                {TABS.map((t) => (
                    <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${tab === t ? 'border-violet-400 text-white' : 'border-transparent text-slate-400 hover:text-white'}`}>
                        {t}
                    </button>
                ))}
            </div>
            {tab === 'Templates' && <Templates />}
            {tab === 'Subscriptions' && <Subscriptions />}
            {tab === 'Orders' && <Orders />}
            {tab === 'Audit trail' && <Audit />}
        </div>
    );
}

function Templates() {
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({ queryKey: ['card-tpl-admin'], queryFn: admin.templates });
    const [msg, setMsg] = useState('');
    const save = useMutation({
        mutationFn: ({ key, body }: { key: string; body: Record<string, unknown> }) => admin.updateTemplate(key, body),
        onSuccess: () => { setMsg('Saved.'); qc.invalidateQueries({ queryKey: ['card-tpl-admin'] }); },
        onError: (e) => setMsg(cardApiError(e)),
    });
    if (isLoading) return <Loader2 className="animate-spin" />;
    return (
        <div className="space-y-3">
            {msg && <p className="text-sm text-violet-300">{msg}</p>}
            <div className="overflow-x-auto rounded-xl border border-slate-700">
                <table className="w-full text-sm">
                    <thead className="bg-slate-800 text-slate-400 text-left">
                        <tr><th className="p-3">Template</th><th className="p-3">Yearly price (₹)</th><th className="p-3">Days</th><th className="p-3">Sales</th><th className="p-3">New purchases</th></tr>
                    </thead>
                    <tbody>
                        {data?.map((t) => <TemplateRow key={t.key} t={t} onSave={(body) => save.mutate({ key: t.key, body })} busy={save.isPending} />)}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-500">Switching a template off stops new purchases and renewals only. Customers with a valid subscription keep it, and you can still extend or grant it manually. A premium template with price 0 cannot be bought online.</p>
        </div>
    );
}

function TemplateRow({ t, onSave, busy }: { t: AdminTemplate; onSave: (b: Record<string, unknown>) => void; busy: boolean }) {
    const [price, setPrice] = useState(String(t.price));
    const free = t.tier === 'free';
    const s = (t.subscribers ?? {}) as Record<string, number>;
    return (
        <tr className="border-t border-slate-700">
            <td className="p-3 font-semibold">{t.name} {free && <span className="text-xs text-slate-500 font-normal">(free, always on)</span>}</td>
            <td className="p-3">
                {free ? '—' : (
                    <div className="flex gap-2 w-44">
                        <input className={input} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
                        <button className={btn} disabled={busy || Number(price) === t.price} onClick={() => onSave({ price: Number(price) })}>Save</button>
                    </div>
                )}
            </td>
            <td className="p-3">{free ? '—' : t.subscription_days}</td>
            <td className="p-3 text-slate-400">{free ? '—' : `${s.active ?? 0} active · ${s.expired ?? 0} expired · ${s.revoked ?? 0} revoked`}</td>
            <td className="p-3">
                {free ? '—' : (
                    <button className={btn} disabled={busy} onClick={() => onSave({ is_enabled: !t.is_enabled })}>{t.is_enabled ? 'Enabled — turn off' : 'Disabled — turn on'}</button>
                )}
            </td>
        </tr>
    );
}

function Subscriptions() {
    const qc = useQueryClient();
    const [status, setStatus] = useState('');
    const [template, setTemplate] = useState('');
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState<string | null>(null);
    const [granting, setGranting] = useState(false);
    const params: Record<string, string> = {};
    if (status) params.status = status;
    if (template) params.template_key = template;
    if (search) params.search = search;
    const { data, isLoading } = useQuery({ queryKey: ['card-sub-admin', params], queryFn: () => admin.subscriptions(params) });
    const { data: templates } = useQuery({ queryKey: ['card-tpl-admin'], queryFn: admin.templates });
    const refresh = () => { qc.invalidateQueries({ queryKey: ['card-sub-admin'] }); qc.invalidateQueries({ queryKey: ['card-sub-detail'] }); qc.invalidateQueries({ queryKey: ['card-tpl-admin'] }); };
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center">
                <div className="relative"><Search size={14} className="absolute left-3 top-3 text-slate-500" /><input className={`${input} pl-8 w-64`} placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                <select className={`${input} w-40`} value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">All statuses</option>
                    {['active', 'scheduled', 'expired', 'revoked'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className={`${input} w-40`} value={template} onChange={(e) => setTemplate(e.target.value)}>
                    <option value="">All templates</option>
                    {templates?.filter((t) => t.tier === 'premium').map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
                </select>
                <button className={btn} onClick={refresh}><RefreshCw size={12} className="inline mr-1" />Refresh</button>
                <button className={`${btn} bg-violet-600 border-violet-500 ml-auto`} onClick={() => setGranting(true)}><Plus size={12} className="inline mr-1" />Grant access</button>
            </div>
            {data && <p className="text-xs text-slate-400">{Object.entries(data.stats).map(([k, v]) => `${v} ${k}`).join(' · ')}</p>}
            {isLoading ? <Loader2 className="animate-spin" /> : (
                <div className="overflow-x-auto rounded-xl border border-slate-700">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-800 text-slate-400 text-left"><tr><th className="p-3">Customer</th><th className="p-3">Template</th><th className="p-3">Status</th><th className="p-3">Starts</th><th className="p-3">Expires</th><th className="p-3">Source</th></tr></thead>
                        <tbody>
                            {data?.subscriptions.map((s: AdminSubscription) => (
                                <tr key={s.id} className="border-t border-slate-700 hover:bg-slate-800/60 cursor-pointer" onClick={() => setOpen(s.id)}>
                                    <td className="p-3">{s.user?.name}<div className="text-xs text-slate-500">{s.user?.email}</div></td>
                                    <td className="p-3 capitalize">{s.template_key}</td>
                                    <td className="p-3"><Pill value={s.status} /></td>
                                    <td className="p-3">{fmt(s.starts_at)}</td>
                                    <td className="p-3">{fmt(s.expires_at)}{s.status === 'active' && <span className="text-xs text-slate-500"> ({s.days_left}d)</span>}</td>
                                    <td className="p-3 text-slate-400">{s.source.replace('_', ' ')}</td>
                                </tr>
                            ))}
                            {!data?.subscriptions.length && <tr><td className="p-6 text-center text-slate-500" colSpan={6}>No subscriptions match.</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}
            {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={refresh} />}
            {granting && <Grant templates={templates ?? []} onClose={() => setGranting(false)} onDone={() => { setGranting(false); refresh(); }} />}
        </div>
    );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center"><h2 className="font-bold text-lg">{title}</h2><button onClick={onClose} className="text-slate-400 hover:text-white">✕</button></div>
                {children}
            </div>
        </div>
    );
}

function Detail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
    const { data, refetch } = useQuery({ queryKey: ['card-sub-detail', id], queryFn: () => admin.subscription(id) });
    const [reason, setReason] = useState('');
    const [days, setDays] = useState('30');
    const [expires, setExpires] = useState('');
    const [msg, setMsg] = useState('');
    const run = useMutation({
        mutationFn: (fn: () => Promise<unknown>) => fn(),
        onSuccess: () => { setMsg('Done.'); setReason(''); refetch(); onChanged(); },
        onError: (e) => setMsg(cardApiError(e)),
    });
    if (!data) return <Modal title="Subscription" onClose={onClose}><Loader2 className="animate-spin" /></Modal>;
    const revoked = data.status === 'revoked';
    return (
        <Modal title={`${data.user?.name} · ${data.template_key}`} onClose={onClose}>
            <div className="flex items-center gap-3"><Pill value={data.status} /><span className="text-sm text-slate-400">{fmt(data.starts_at)} → {fmt(data.expires_at)}</span></div>
            <input className={input} placeholder="Reason (kept in the audit trail)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex flex-wrap gap-2 items-center">
                <input className={`${input} w-24`} type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} />
                <button className={btn} disabled={run.isPending} onClick={() => run.mutate(() => admin.extend(id, { days: Number(days), reason }))}>Extend by days</button>
                <input className={`${input} w-44`} type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
                <button className={btn} disabled={run.isPending || !expires} onClick={() => run.mutate(() => admin.setDates(id, { expires_at: new Date(expires + 'T23:59:59').toISOString(), reason }))}>Set expiry</button>
            </div>
            <div className="flex gap-2">
                {revoked
                    ? <button className={`${btn} border-emerald-500`} disabled={run.isPending} onClick={() => run.mutate(() => admin.restore(id, reason))}>Restore access</button>
                    : <button className={`${btn} border-red-500 text-red-300`} disabled={run.isPending} onClick={() => run.mutate(() => admin.revoke(id, reason))}>Revoke access</button>}
            </div>
            {msg && <p className="text-sm text-violet-300">{msg}</p>}
            <h3 className="font-semibold text-sm pt-2">History</h3>
            <Events events={data.events} />
            <h3 className="font-semibold text-sm pt-2">Payments</h3>
            {data.orders.length ? data.orders.map((o) => (
                <div key={o.id} className="text-xs flex justify-between border-b border-slate-800 py-1"><span>{o.order_no} · {o.kind} · {o.payment_mode ?? '—'}</span><span>₹{o.amount} <Pill value={o.status} /></span></div>
            )) : <p className="text-xs text-slate-500">No payments recorded.</p>}
        </Modal>
    );
}

function Events({ events }: { events: AdminEvent[] }) {
    if (!events.length) return <p className="text-xs text-slate-500">Nothing yet.</p>;
    return (
        <div className="space-y-1">
            {events.map((e) => (
                <div key={e.id} className="text-xs border-b border-slate-800 py-1">
                    <span className="font-semibold capitalize">{e.action.replace('_', ' ')}</span> · {e.template_key} · by {e.actor_name || e.actor_kind} · {new Date(e.created_at).toLocaleString('en-IN')}
                    {e.reason && <span className="text-slate-400"> — {e.reason}</span>}
                </div>
            ))}
        </div>
    );
}

function Grant({ templates, onClose, onDone }: { templates: AdminTemplate[]; onClose: () => void; onDone: () => void }) {
    const [q, setQ] = useState('');
    const [user, setUser] = useState<{ id: string; label: string } | null>(null);
    const [template, setTemplate] = useState('');
    const [kind, setKind] = useState('admin_grant');
    const [mode, setMode] = useState<'days' | 'date'>('days');
    const [days, setDays] = useState('365');
    const [expires, setExpires] = useState('');
    const [startsAt, setStartsAt] = useState('');
    const [amount, setAmount] = useState('');
    const [payMode, setPayMode] = useState('cash');
    const [ref, setRef] = useState('');
    const [reason, setReason] = useState('');
    const [msg, setMsg] = useState('');
    const { data: found } = useQuery({
        queryKey: ['card-grant-users', q],
        enabled: q.trim().length >= 2 && !user,
        queryFn: async () => (await api.get('/admin/users', { params: { search: q, limit: 6 } })).data.data.users as Array<{ id?: string; _id?: string; name: string; email: string }>,
    });
    const go = useMutation({
        mutationFn: () => admin.grant({
            user_id: user!.id, template_key: template, kind, reason,
            ...(mode === 'days' ? { duration_days: Number(days) } : { expires_at: new Date(expires + 'T23:59:59').toISOString() }),
            ...(startsAt ? { starts_at: new Date(startsAt).toISOString() } : {}),
            ...(kind === 'manual_payment' ? { payment: { amount: Number(amount), mode: payMode, reference: ref } } : {}),
        }),
        onSuccess: onDone,
        onError: (e) => setMsg(cardApiError(e)),
    });
    // What is still missing, in plain words. Shown next to each field once Grant access has been pressed.
    const [tried, setTried] = useState(false);
    const problems: Record<string, string> = {};
    if (!user) problems.user = q.trim() ? 'Tap the customer in the list below to select them. Typing the email is not enough.' : 'Search and select the customer.';
    if (!template) problems.template = 'Choose which template to give.';
    if (kind === 'manual_payment' && !(Number(amount) >= 0 && amount.trim() !== '')) problems.amount = 'Enter the amount received (0 if none).';
    if (mode === 'days' && !(Number(days) >= 1)) problems.days = 'Enter how many days (1 or more).';
    if (mode === 'date' && !expires) problems.expires = 'Choose the date the access ends.';
    const missing = Object.values(problems);
    const err = (k: string) => (tried && problems[k] ? <p className="text-xs text-red-300 mt-1" role="alert">{problems[k]}</p> : null);
    const bad = (k: string) => (tried && problems[k] ? ' !border-red-400' : '');
    const label = 'block text-xs font-semibold text-slate-300 mb-1';
    const submit = () => { setTried(true); setMsg(''); if (!missing.length) go.mutate(); };
    return (
        <Modal title="Grant template access" onClose={onClose}>
            <div>
                <span className={label}>Customer <span className="text-red-300">*</span></span>
                {user ? (
                    <div className="text-sm flex justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2"><span>Selected: {user.label}</span><button className="text-xs text-violet-300" onClick={() => setUser(null)}>Change</button></div>
                ) : (
                    <div>
                        <input className={`${input}${bad('user')}`} placeholder="Search the customer by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
                        {found?.map((u) => <button key={u.id ?? u._id} className="block w-full text-left text-sm p-2 mt-1 rounded border border-violet-500/40 bg-violet-500/10 hover:bg-violet-500/20" onClick={() => setUser({ id: (u.id ?? u._id)!, label: `${u.name} (${u.email})` })}>{u.name} <span className="text-slate-400">{u.email}</span> <span className="text-violet-300 text-xs">· tap to select</span></button>)}
                        {q.trim().length >= 2 && found && found.length === 0 && <p className="text-xs text-slate-400 mt-1">No customer found with that name or email.</p>}
                    </div>
                )}
                {err('user')}
            </div>
            <div>
                <span className={label}>Template <span className="text-red-300">*</span></span>
                <select className={`${input}${bad('template')}`} value={template} onChange={(e) => setTemplate(e.target.value)}>
                    <option value="">Choose a template</option>
                    {templates.filter((t) => t.tier === 'premium').map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
                </select>
                {err('template')}
            </div>
            <div>
                <span className={label}>Type of access</span>
                <select className={input} value={kind} onChange={(e) => setKind(e.target.value)}>
                    <option value="admin_grant">Grant (no payment)</option>
                    <option value="complimentary">Complimentary</option>
                    <option value="manual_payment">Manual payment received</option>
                </select>
            </div>
            {kind === 'manual_payment' && (
                <div className="grid grid-cols-3 gap-2">
                    <label className="block"><span className={label}>Amount (₹) <span className="text-red-300">*</span></span><input className={`${input}${bad('amount')}`} type="number" min={0} placeholder="e.g. 999" value={amount} onChange={(e) => setAmount(e.target.value)} />{err('amount')}</label>
                    <label className="block"><span className={label}>Paid by</span><select className={input} value={payMode} onChange={(e) => setPayMode(e.target.value)}>{['cash', 'upi', 'bank_transfer', 'card', 'cheque', 'other'].map((m) => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></label>
                    <label className="block"><span className={label}>Reference (optional)</span><input className={input} placeholder="Receipt or UPI id" value={ref} onChange={(e) => setRef(e.target.value)} /></label>
                </div>
            )}
            <div>
                <span className={label}>How long it lasts <span className="text-red-300">*</span></span>
                <div className="flex gap-2 items-start">
                    <select className={`${input} w-44`} value={mode} onChange={(e) => setMode(e.target.value as 'days' | 'date')}><option value="days">For a number of days</option><option value="date">Until a date</option></select>
                    <div className="flex-1">
                        {mode === 'days' ? <input className={`${input}${bad('days')}`} type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} /> : <input className={`${input}${bad('expires')}`} type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />}
                        {err('days')}{err('expires')}
                    </div>
                </div>
            </div>
            <label className="text-xs font-semibold text-slate-300 block">Start date (optional, leave empty to start now)<input className={`${input} mt-1 font-normal`} type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></label>
            <label className="block"><span className={label}>Reason (optional, kept in the audit trail)</span><input className={input} placeholder="Why is this access being given?" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
            {tried && missing.length > 0 && <div className="text-sm text-red-200 bg-red-500/10 border border-red-500/40 rounded-lg px-3 py-2" role="alert"><p className="font-semibold">Please fix {missing.length === 1 ? 'this' : 'these'} first:</p><ul className="list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul></div>}
            {msg && <p className="text-sm text-red-300">{msg}</p>}
            <button className={`${btn} bg-violet-600 border-violet-500 w-full py-2`} disabled={go.isPending} onClick={submit}>{go.isPending ? 'Saving…' : 'Grant access'}</button>
        </Modal>
    );
}

function Orders() {
    const { data, isLoading } = useQuery({ queryKey: ['card-orders-admin'], queryFn: () => admin.orders({ limit: 50 }) });
    if (isLoading) return <Loader2 className="animate-spin" />;
    return (
        <div className="overflow-x-auto rounded-xl border border-slate-700">
            <table className="w-full text-sm">
                <thead className="bg-slate-800 text-slate-400 text-left"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Template</th><th className="p-3">Amount</th><th className="p-3">Method</th><th className="p-3">Status</th><th className="p-3">Date</th></tr></thead>
                <tbody>
                    {data?.orders.map((o) => (
                        <tr key={o.id} className="border-t border-slate-700">
                            <td className="p-3">{o.order_no}<div className="text-xs text-slate-500">{o.kind}</div></td>
                            <td className="p-3">{o.user?.name}<div className="text-xs text-slate-500">{o.user?.email}</div></td>
                            <td className="p-3 capitalize">{o.template_key}</td>
                            <td className="p-3">₹{o.amount}</td>
                            <td className="p-3 text-slate-400">{o.payment_mode ?? '—'}{o.payment_reference ? ` · ${o.payment_reference}` : ''}</td>
                            <td className="p-3"><Pill value={o.status} />{o.fulfilment_error && <div className="text-xs text-red-300">{o.fulfilment_error}</div>}</td>
                            <td className="p-3">{fmt(o.created_at)}</td>
                        </tr>
                    ))}
                    {!data?.orders.length && <tr><td className="p-6 text-center text-slate-500" colSpan={7}>No orders yet.</td></tr>}
                </tbody>
            </table>
        </div>
    );
}

function Audit() {
    const { data, isLoading } = useQuery({ queryKey: ['card-audit-admin'], queryFn: () => admin.audit({ limit: 100 }) });
    if (isLoading) return <Loader2 className="animate-spin" />;
    return <div className="rounded-xl border border-slate-700 p-4"><Events events={data?.events ?? []} /></div>;
}
