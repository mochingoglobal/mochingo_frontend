'use client';

/** Customer plans: create for offline payments, renew, change expiry, manage QR codes, clear and delete. */
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { LEVEL_INFO, NO_SLOTS, SMART_LEVELS, expiryText, formatDate, inr, slotText, slotsFromTotal, totalQty, type SmartLevel } from '@/lib/smartQrApi';
import {
    Busy, Check, Field, Message, Modal, Pager, State, adminSmart, card, chip, danger, fromLocalInput, input, muted,
    primary, row, secondary, toLocalInput, useAction, type LicenceDetail, QuantityFields, quantitiesOf, quantitiesValid,
} from './shared';

const STATES = [['all', 'All'], ['active', 'Active'], ['expiring', 'Expiring in 7 days'], ['expired', 'Expired'], ['cancelled', 'Cancelled']] as const;
const MODES = [['bank_transfer', 'Bank transfer'], ['upi', 'UPI'], ['cash', 'Cash'], ['cheque', 'Cheque'], ['other', 'Other'], ['free', 'Free of charge']] as const;

export default function CustomersTab() {
    const [state, setState] = useState('all');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const [creating, setCreating] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [selected, setSelected] = useState<string[]>([]);
    const action = useAction();
    const licences = useQuery({ queryKey: ['admin-smart', 'licences', state, q, page], queryFn: () => adminSmart.licences({ state, q, page, limit: 20 }) });

    return (
        <section className={`${card} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-black">Customer plans</h2>
                    <p className={`text-sm ${muted}`}>One plan per purchase. All its QR codes expire together.</p>
                </div>
                <button type="button" className={primary} onClick={() => setCreating(true)}><Plus size={16} /> Create Smart QRs for a customer</button>
            </div>
            <div className="flex flex-wrap gap-2">
                {STATES.map(([key, label]) => (
                    <button key={key} type="button" className={chip(state === key)} onClick={() => { setState(key); setPage(1); setSelected([]); }}>{label}</button>
                ))}
            </div>
            <input className={input} type="search" aria-label="Search customers" placeholder="Search by customer name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <Message value={action.message} />
            {state === 'expired' && selected.length > 0 && (
                <button
                    type="button" className={danger} disabled={action.busy}
                    onClick={async () => {
                        if (!window.confirm(`Permanently delete ${selected.length} expired plan(s) with all their QR codes and scan data? This cannot be undone.`)) return;
                        if (await action.run(() => adminSmart.deleteExpired(selected), 'Expired plans deleted.')) setSelected([]);
                    }}
                >
                    Delete {selected.length} selected
                </button>
            )}
            <State query={licences} />
            {licences.data?.items.length === 0 && <p className={`py-6 text-center text-sm ${muted}`}>No plans found.</p>}
            <ul className="space-y-3">
                {licences.data?.items.map((l) => (
                    <li key={l.id} className={`${row} flex flex-wrap items-center gap-3`}>
                        {state === 'expired' && (
                            <input type="checkbox" aria-label={`Select plan of ${l.customer?.email}`} className="h-5 w-5 accent-[#F2EDE7]" checked={selected.includes(l.id)}
                                onChange={(e) => setSelected(e.target.checked ? [...selected, l.id] : selected.filter((i) => i !== l.id))} />
                        )}
                        <div className="min-w-0 flex-1 basis-56">
                            <p className="truncate font-bold">{l.customer?.name ?? 'Unknown'} <span className={`font-normal ${muted}`}>{l.customer?.email}</span></p>
                            <p className={`text-sm ${muted}`}>{slotText(l.slots)} · {l.term.label} · {totalQty(l.used)} of {totalQty(l.slots)} created</p>
                            <p className={`text-sm ${l.status === 'cancelled' || l.expired ? 'text-red-300' : ''}`}>{l.status === 'cancelled' ? 'Cancelled' : expiryText(l.expires_at)}</p>
                        </div>
                        <button type="button" className={secondary} onClick={() => setOpenId(l.id)}>Manage</button>
                    </li>
                ))}
            </ul>
            {licences.data && <Pager {...licences.data} onPage={setPage} />}
            {creating && <CreateForCustomer onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); setOpenId(id); }} />}
            {openId && <PlanModal id={openId} onClose={() => setOpenId(null)} />}
        </section>
    );
}

interface PaymentForm { mode: string; reference: string; paid_at: string }
const emptyPayment: PaymentForm = { mode: 'bank_transfer', reference: '', paid_at: '' };

function PaymentFields({ value, onChange, applyTax, onTax, invoice, onInvoice }: {
    value: PaymentForm; onChange: (v: PaymentForm) => void;
    applyTax: boolean; onTax: (v: boolean) => void; invoice: boolean; onInvoice: (v: boolean) => void;
}) {
    return (
        <fieldset className={`${row} space-y-3`}>
            <legend className="px-1 text-sm font-bold">Payment received by the company</legend>
            <div className="grid gap-3 sm:grid-cols-3">
                <Field label="How they paid">
                    <select className={input} value={value.mode} onChange={(e) => onChange({ ...value, mode: e.target.value })}>
                        {MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                </Field>
                <Field label="Reference"><input className={input} maxLength={100} value={value.reference} onChange={(e) => onChange({ ...value, reference: e.target.value })} /></Field>
                <Field label="Paid on" hint="Empty = now"><input className={input} type="datetime-local" value={value.paid_at} onChange={(e) => onChange({ ...value, paid_at: e.target.value })} /></Field>
            </div>
            <div className="flex flex-wrap gap-x-6">
                <Check label="Apply GST from settings" checked={applyTax} onChange={onTax} />
                <Check label="Issue an invoice number" checked={invoice} onChange={onInvoice} />
            </div>
        </fieldset>
    );
}

const paymentBody = (p: PaymentForm) => ({ ...p, paid_at: fromLocalInput(p.paid_at) });

function CreateForCustomer({ onClose, onCreated }: { onClose: () => void; onCreated: (licenceId: string) => void }) {
    const settings = useQuery({ queryKey: ['admin-smart', 'settings'], queryFn: adminSmart.settings });
    const action = useAction();
    const [form, setForm] = useState({ email: '', name: '', term_key: '1y', starts_at: '', expires_at: '', price: '', discount: '', renewal_price: '', note: '', company: '', gstin: '' });
    const [quantities, setQuantities] = useState(() => quantitiesOf(NO_SLOTS));
    const [payment, setPayment] = useState(emptyPayment);
    const [applyTax, setApplyTax] = useState(false);
    const [invoice, setInvoice] = useState(true);
    const text = (key: keyof typeof form, label: string, type = 'text', hint?: string) => (
        <Field label={label} hint={hint}>
            <input className={input} type={type} {...(type === 'number' ? { min: 0, step: '0.01' } : {})} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </Field>
    );

    return (
        <Modal title="Create Smart QRs for a customer" onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    let licenceId = '';
                    const ok = await action.run(async () => {
                        const result = await adminSmart.createOfflineOrder({
                            ...form, slots: slotsFromTotal(quantities.total, quantities.count, quantities.analytics), starts_at: fromLocalInput(form.starts_at), expires_at: fromLocalInput(form.expires_at),
                            payment: paymentBody(payment), apply_tax: applyTax, issue_invoice: invoice,
                        });
                        licenceId = result.licence_id;
                    }, 'Created.');
                    if (ok) onCreated(licenceId);
                }}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    {text('email', 'Customer Google email', 'email', 'They see these QR codes when they sign in with this email.')}
                    {text('name', 'Customer name', 'text', 'Needed for a new customer.')}
                </div>
                <QuantityFields value={quantities} onChange={setQuantities} />
                <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Term">
                        <select className={input} value={form.term_key} onChange={(e) => setForm({ ...form, term_key: e.target.value })}>
                            {settings.data?.terms.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                        </select>
                    </Field>
                    {text('starts_at', 'Starts', 'datetime-local', 'Empty = now')}
                    {text('expires_at', 'Custom expiry', 'datetime-local', 'Empty = start + term')}
                    {text('price', 'Price before discount (₹)', 'number', 'Empty = price grid')}
                    {text('discount', 'Discount (₹)', 'number')}
                    {text('renewal_price', 'Renewal price (₹)', 'number', 'Empty = price before discount')}
                    {text('company', 'Customer company')}
                    {text('gstin', 'Customer GSTIN')}
                    {text('note', 'Internal note')}
                </div>
                <PaymentFields value={payment} onChange={setPayment} applyTax={applyTax} onTax={setApplyTax} invoice={invoice} onInvoice={setInvoice} />
                <Message value={action.message} />
                <button type="submit" className={`w-full ${primary}`} disabled={action.busy || !quantitiesValid(quantities)}><Busy on={action.busy} /> Create Smart QR plan</button>
            </form>
        </Modal>
    );
}

function PlanModal({ id, onClose }: { id: string; onClose: () => void }) {
    const detail = useQuery({ queryKey: ['admin-smart', 'licence', id], queryFn: () => adminSmart.licence(id), retry: false });
    return (
        <Modal title="Manage plan" onClose={onClose}>
            {detail.data ? <PlanBody detail={detail.data} onDeleted={onClose} /> : <State query={detail} />}
        </Modal>
    );
}

function PlanBody({ detail, onDeleted }: { detail: LicenceDetail; onDeleted: () => void }) {
    const { licence, customer, qrs, orders } = detail;
    const action = useAction();
    const [panel, setPanel] = useState<'renew' | 'expiry' | 'upgrade' | 'qr' | null>(null);
    const toggle = (p: typeof panel) => { setPanel(panel === p ? null : p); action.setMessage(null); };
    const active = licence.status === 'active';

    return (
        <div className="space-y-5">
            <div className={row}>
                <p className="font-bold">{customer?.name} <span className={`font-normal ${muted}`}>{customer?.email}</span></p>
                {customer && !customer.has_logged_in && <p className="text-sm text-amber-300">This customer has not signed in yet.</p>}
                <p className="mt-1 text-sm">{slotText(licence.slots)} · {licence.term.label} · renews at {inr(licence.renewal_price)}</p>
                <p className={`text-sm ${licence.expired ? 'text-red-300' : muted}`}>{active ? expiryText(licence.expires_at) : 'Cancelled'}</p>
            </div>

            <div className="flex flex-wrap gap-2">
                {active && (
                    <>
                        <button type="button" className={chip(panel === 'qr')} onClick={() => toggle('qr')}>Add QR code</button>
                        <button type="button" className={chip(panel === 'renew')} onClick={() => toggle('renew')}>Renew</button>
                        <button type="button" className={chip(panel === 'expiry')} onClick={() => toggle('expiry')}>Change expiry or renewal price</button>
                        <button type="button" className={chip(panel === 'upgrade')} onClick={() => toggle('upgrade')}>Upgrade slots</button>
                    </>
                )}
                {customer && (
                    <button type="button" className={danger} disabled={action.busy}
                        onClick={() => window.confirm(`Clear all scan counts and timestamps for ${customer.email}? This cannot be undone.`)
                            && action.run(() => adminSmart.clearScans({ scope: 'user', id: customer.id, mode: 'all' }), 'All scan data for this customer was cleared.')}>
                        Clear this customer&apos;s scans
                    </button>
                )}
                {(licence.expired || !active) && (
                    <button type="button" className={danger} disabled={action.busy}
                        onClick={async () => {
                            if (!window.confirm('Permanently delete this plan, its QR codes and scan data? This cannot be undone.')) return;
                            if (await action.run(() => adminSmart.deleteExpired([licence.id]), 'Deleted.')) onDeleted();
                        }}>
                        Delete plan
                    </button>
                )}
            </div>
            <Message value={action.message} />

            {panel === 'qr' && <AddQr licenceId={licence.id} action={action} done={() => setPanel(null)} />}
            {panel === 'renew' && <RenewForm detail={detail} action={action} done={() => setPanel(null)} />}
            {panel === 'expiry' && <ExpiryForm detail={detail} action={action} done={() => setPanel(null)} />}
            {panel === 'upgrade' && <UpgradeForm detail={detail} action={action} done={() => setPanel(null)} />}

            <div>
                <h3 className="font-black">QR codes ({qrs.length})</h3>
                {qrs.length === 0 && <p className={`mt-2 text-sm ${muted}`}>None created yet.</p>}
                <ul className="mt-2 space-y-2">
                    {qrs.map((qr) => (
                        <li key={qr.id} className={`${row} flex flex-wrap items-center gap-2`}>
                            <div className="min-w-0 flex-1 basis-52">
                                <p className="truncate font-bold">{qr.label} <span className={`text-xs font-normal ${muted}`}>{LEVEL_INFO[qr.level].name}{qr.scan_count !== null && ` · ${qr.scan_count} scans`}</span></p>
                                <p className={`truncate text-xs ${muted}`}>{qr.scan_url} → {qr.destination_url || 'link not set yet'}</p>
                            </div>
                            <select
                                aria-label={`Scan counting for ${qr.label}`}
                                className={`${input} !h-10 !w-auto`}
                                value={qr.level}
                                disabled={action.busy}
                                onChange={(e) => void action.run(() => adminSmart.updateQr(qr.id, { level: e.target.value }), 'Scan counting changed.')}
                            >
                                <option value="basic">Off</option><option value="count">Scan count</option><option value="analytics">Analytics</option>
                            </select>
                            <Link href={`/portal-x/smart-qr/qr/${qr.id}`} className={secondary}>Edit and download</Link>
                            {qr.level !== 'basic' && (
                                <button type="button" className={secondary} disabled={action.busy}
                                    onClick={() => window.confirm(`Reset the count and timestamps of "${qr.label}"? This cannot be undone.`)
                                        && action.run(() => adminSmart.clearScans({ scope: 'qr', id: qr.id, mode: 'all' }), 'Scan data cleared.')}>
                                    Clear scans
                                </button>
                            )}
                            {qr.level === 'analytics' && (
                                <button type="button" className={secondary} disabled={action.busy}
                                    onClick={() => window.confirm(`Clear only the timestamps (chart history) of "${qr.label}"? The total count is kept.`)
                                        && action.run(() => adminSmart.clearScans({ scope: 'qr', id: qr.id, mode: 'timestamps' }), 'Timestamps cleared.')}>
                                    Clear history only
                                </button>
                            )}
                            {licence.expired && (
                                <button type="button" className={danger} disabled={action.busy}
                                    onClick={() => window.confirm(`Delete the expired QR "${qr.label}"? This cannot be undone.`) && action.run(() => adminSmart.deleteQr(qr.id), 'QR deleted.')}>
                                    Delete
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            </div>

            <div>
                <h3 className="font-black">Orders on this plan</h3>
                <ul className="mt-2 space-y-2">
                    {orders.map((o) => (
                        <li key={o.id} className={`${row} flex flex-wrap items-center justify-between gap-2 text-sm`}>
                            <span>{o.order_no} · {o.kind} · {o.source === 'admin' ? 'offline' : 'online'} · {formatDate(o.created_at)}{o.note && ` · ${o.note}`}</span>
                            <span className="flex items-center gap-3"><strong>{inr(o.amounts.total)}</strong><Link className="underline underline-offset-4" href={`/portal-x/smart-qr/orders/${o.id}`}>Invoice</Link></span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

type Sub = { action: ReturnType<typeof useAction>; done: () => void };

function AddQr({ licenceId, action, done }: Sub & { licenceId: string }) {
    const [form, setForm] = useState({ level: 'basic' as SmartLevel, label: '', destination_url: '' });
    return (
        <form className={`${row} space-y-3`} onSubmit={async (e) => {
            e.preventDefault();
            if (await action.run(() => adminSmart.createQr({ ...form, licence_id: licenceId }), 'QR code created.')) done();
        }}>
            <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Type" hint="A slot is added if none is free.">
                    <select className={input} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as SmartLevel })}>
                        {SMART_LEVELS.map((l) => <option key={l} value={l}>{LEVEL_INFO[l].name}</option>)}
                    </select>
                </Field>
                <Field label="Name"><input required maxLength={80} className={input} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></Field>
                <Field label="Destination link"><input required className={input} value={form.destination_url} onChange={(e) => setForm({ ...form, destination_url: e.target.value })} /></Field>
            </div>
            <button type="submit" className={primary} disabled={action.busy}><Busy on={action.busy} /> Create QR code</button>
        </form>
    );
}

function RenewForm({ detail, action, done }: Sub & { detail: LicenceDetail }) {
    const settings = useQuery({ queryKey: ['admin-smart', 'settings'], queryFn: adminSmart.settings });
    const current = detail.licence.term.key;
    const [form, setForm] = useState({ term_key: current, price: '', discount: '', expires_at: '', note: '' });
    const [payment, setPayment] = useState(emptyPayment);
    const [applyTax, setApplyTax] = useState(false);
    const [invoice, setInvoice] = useState(true);
    return (
        <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            const body = { ...form, expires_at: fromLocalInput(form.expires_at), payment: paymentBody(payment), apply_tax: applyTax, issue_invoice: invoice };
            if (await action.run(() => adminSmart.renew(detail.licence.id, body), 'Plan renewed.')) done();
        }}>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Term">
                    <select className={input} value={form.term_key} onChange={(e) => setForm({ ...form, term_key: e.target.value })}>
                        {!settings.data?.terms.some((t) => t.key === current) && <option value={current}>{detail.licence.term.label}</option>}
                        {settings.data?.terms.map((t) => <option key={t.key} value={t.key}>{t.label}{t.key === current ? ' (current)' : ''}</option>)}
                    </select>
                </Field>
                <Field label="Price (₹)" hint={form.term_key === current ? `Empty = ${inr(detail.licence.renewal_price)}` : 'Required for a new term'}>
                    <input type="number" min={0} step="0.01" className={input} required={form.term_key !== current} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </Field>
                <Field label="Discount (₹)"><input type="number" min={0} className={input} value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></Field>
                <Field label="Custom expiry" hint="Empty = add the term"><input type="datetime-local" className={input} value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></Field>
            </div>
            <PaymentFields value={payment} onChange={setPayment} applyTax={applyTax} onTax={setApplyTax} invoice={invoice} onInvoice={setInvoice} />
            <button type="submit" className={primary} disabled={action.busy}><Busy on={action.busy} /> Record payment and renew</button>
        </form>
    );
}

function ExpiryForm({ detail, action, done }: Sub & { detail: LicenceDetail }) {
    const [expires, setExpires] = useState(toLocalInput(detail.licence.expires_at));
    const [price, setPrice] = useState(String(detail.licence.renewal_price));
    return (
        <form className={`${row} space-y-3`} onSubmit={async (e) => {
            e.preventDefault();
            if (await action.run(() => adminSmart.updateLicence(detail.licence.id, { expires_at: fromLocalInput(expires), renewal_price: price }), 'Plan updated.')) done();
        }}>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Expires"><input type="datetime-local" required className={input} value={expires} onChange={(e) => setExpires(e.target.value)} /></Field>
                <Field label="Renewal price (₹)"><input type="number" min={0} step="0.01" required className={input} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
            </div>
            <button type="submit" className={primary} disabled={action.busy}><Busy on={action.busy} /> Save changes</button>
        </form>
    );
}

function UpgradeForm({ detail, action, done }: Sub & { detail: LicenceDetail }) {
    const [from, setFrom] = useState<SmartLevel>('basic');
    const [to, setTo] = useState<SmartLevel>('analytics');
    const [qrId, setQrId] = useState('');
    const [qty, setQty] = useState(1);
    const [price, setPrice] = useState('');
    const [payment, setPayment] = useState(emptyPayment);
    const [applyTax, setApplyTax] = useState(false);
    const [invoice, setInvoice] = useState(true);
    return (
        <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            const body = { from, to, qr_id: qrId || undefined, qty, price, payment: paymentBody(payment), apply_tax: applyTax, issue_invoice: invoice };
            if (await action.run(() => adminSmart.upgrade(detail.licence.id, body), 'Upgraded.')) done();
        }}>
            <div className="grid gap-3 sm:grid-cols-3">
                <Field label="From">
                    <select className={input} value={from} onChange={(e) => { setFrom(e.target.value as SmartLevel); setQrId(''); }}>
                        <option value="basic">Basic</option><option value="count">Scan count</option>
                    </select>
                </Field>
                <Field label="To">
                    <select className={input} value={to} onChange={(e) => setTo(e.target.value as SmartLevel)}>
                        <option value="count">Scan count</option><option value="analytics">Analytics</option>
                    </select>
                </Field>
                <Field label="Which">
                    <select className={input} value={qrId} onChange={(e) => setQrId(e.target.value)}>
                        <option value="">Unused slots</option>
                        {detail.qrs.filter((q) => q.level === from).map((q) => <option key={q.id} value={q.id}>QR: {q.label}</option>)}
                    </select>
                </Field>
                {!qrId && <Field label="How many"><input type="number" min={1} className={input} value={qty || ''} onChange={(e) => setQty(Number(e.target.value))} /></Field>}
                <Field label="Price (₹)" hint="Also added to the renewal price."><input type="number" min={0} step="0.01" required className={input} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
            </div>
            <PaymentFields value={payment} onChange={setPayment} applyTax={applyTax} onTax={setApplyTax} invoice={invoice} onInvoice={setInvoice} />
            <button type="submit" className={primary} disabled={action.busy}><Busy on={action.busy} /> Record payment and upgrade</button>
        </form>
    );
}
