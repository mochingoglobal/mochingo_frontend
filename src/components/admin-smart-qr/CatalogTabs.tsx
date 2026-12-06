'use client';

/** Packages and coupons. */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { NO_SLOTS, formatDate, inr, slotText, slotsFromTotal, type Term } from '@/lib/smartQrApi';
import { TermPicker } from './PricingTab';
import {
    Busy, Check, Field, Message, Modal, State, adminSmart, card, danger, fromLocalInput, input, muted, primary, row,
    secondary, toLocalInput, useAction, type Coupon, type Package, QuantityFields, quantitiesOf, quantitiesValid,
} from './shared';

const useTerms = () => useQuery({ queryKey: ['admin-smart', 'settings'], queryFn: adminSmart.settings }).data?.terms ?? [];

export function PackagesTab() {
    const packages = useQuery({ queryKey: ['admin-smart', 'packages'], queryFn: adminSmart.packages });
    const terms = useTerms();
    const action = useAction();
    const [editing, setEditing] = useState<Package | 'new' | null>(null);

    return (
        <section className={`${card} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-black">Packages</h2>
                    <p className={`text-sm ${muted}`}>Cards customers see first. “Build your own” is always shown last.</p>
                </div>
                <button type="button" className={primary} onClick={() => setEditing('new')}><Plus size={16} /> New package</button>
            </div>
            <Message value={action.message} />
            <State query={packages} />
            {packages.data?.length === 0 && <p className={`py-6 text-center text-sm ${muted}`}>No packages yet.</p>}
            <ul className="grid gap-3 sm:grid-cols-2">
                {packages.data?.map((p) => (
                    <li key={p.id} className={row}>
                        <p className="font-black">{p.name} {p.popular && <span className="ml-1 rounded-full bg-mochingo-warm-oat px-2 py-0.5 text-[11px] text-mochingo-rich-black">Popular</span>}</p>
                        <p className={`mt-1 text-sm ${muted}`}>{slotText(p.slots)} · {terms.find((t) => t.key === p.term_key)?.label ?? p.term_key}</p>
                        <p className="mt-1 text-sm">{p.price_mode === 'fixed' ? inr(p.fixed_price) : `Grid price minus ${p.discount_percent}%`}{!p.active && ' · hidden'}</p>
                        <div className="mt-3 flex gap-2">
                            <button type="button" className={secondary} onClick={() => setEditing(p)}>Edit</button>
                            <button type="button" className={danger} disabled={action.busy} onClick={() => window.confirm(`Delete the package "${p.name}"?`) && action.run(() => adminSmart.deletePackage(p.id), 'Package deleted.')}>Delete</button>
                        </div>
                    </li>
                ))}
            </ul>
            {editing && <PackageForm initial={editing === 'new' ? null : editing} terms={terms} onClose={() => setEditing(null)} />}
        </section>
    );
}

function PackageForm({ initial, terms, onClose }: { initial: Package | null; terms: Term[]; onClose: () => void }) {
    const action = useAction();
    const [form, setForm] = useState<Omit<Package, 'id'>>(initial ?? {
        name: '', description: '', slots: NO_SLOTS, term_key: terms[terms.length - 1]?.key ?? '', price_mode: 'fixed',
        fixed_price: 0, discount_percent: 10, popular: false, active: true, sort: 0,
    });
    const [quantities, setQuantities] = useState(() => quantitiesOf(initial?.slots ?? NO_SLOTS));
    return (
        <Modal title={initial ? 'Edit package' : 'New package'} onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const slots = slotsFromTotal(quantities.total, quantities.count, quantities.analytics);
                    if (await action.run(() => adminSmart.savePackage(initial?.id ?? null, { ...form, slots }), 'Saved.')) onClose();
                }}
            >
                <Field label="Package name"><input required maxLength={60} className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label="Short description"><input maxLength={200} className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
                <QuantityFields value={quantities} onChange={setQuantities} />
                <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Term">
                        <select className={input} value={form.term_key} onChange={(e) => setForm({ ...form, term_key: e.target.value })}>
                            {terms.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                        </select>
                    </Field>
                    <Field label="Pricing">
                        <select className={input} value={form.price_mode} onChange={(e) => setForm({ ...form, price_mode: e.target.value as Package['price_mode'] })}>
                            <option value="fixed">Fixed price</option><option value="discount">% off grid price</option>
                        </select>
                    </Field>
                    {form.price_mode === 'fixed'
                        ? <Field label="Price (₹)"><input type="number" min={0} step="0.01" className={input} value={form.fixed_price || ''} onChange={(e) => setForm({ ...form, fixed_price: Number(e.target.value) })} /></Field>
                        : <Field label="Discount (%)"><input type="number" min={0} max={100} className={input} value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: Number(e.target.value) })} /></Field>}
                </div>
                <Field label="Display order"><input type="number" min={0} className={`${input} !w-28`} value={form.sort} onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })} /></Field>
                <div className="flex gap-6">
                    <Check label="Mark as popular" checked={form.popular} onChange={(popular) => setForm({ ...form, popular })} />
                    <Check label="Visible to customers" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
                </div>
                <Message value={action.message} />
                <button type="submit" className={`w-full ${primary}`} disabled={action.busy || !quantitiesValid(quantities)}><Busy on={action.busy} /> Save package</button>
            </form>
        </Modal>
    );
}

export function CouponsTab() {
    const coupons = useQuery({ queryKey: ['admin-smart', 'coupons'], queryFn: adminSmart.coupons });
    const terms = useTerms();
    const action = useAction();
    const [editing, setEditing] = useState<Coupon | 'new' | null>(null);

    return (
        <section className={`${card} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black">Coupons</h2>
                <button type="button" className={primary} onClick={() => setEditing('new')}><Plus size={16} /> New coupon</button>
            </div>
            <Message value={action.message} />
            <State query={coupons} />
            {coupons.data?.length === 0 && <p className={`py-6 text-center text-sm ${muted}`}>No coupons yet.</p>}
            <ul className="space-y-3">
                {coupons.data?.map((c) => (
                    <li key={c.id} className={`${row} flex flex-wrap items-center justify-between gap-3`}>
                        <div>
                            <p className="font-black tracking-wide">{c.code} {!c.active && <span className={`text-sm font-normal ${muted}`}>(off)</span>}</p>
                            <p className={`text-sm ${muted}`}>
                                {c.type === 'percent' ? `${c.value}% off` : `${inr(c.value)} off`} · used {c.uses}{c.usage_limit ? ` of ${c.usage_limit}` : ''}
                                {c.valid_to && ` · until ${formatDate(c.valid_to)}`}
                                {c.stackable ? ' · combines with offers' : ' · not combined'}
                                {c.renewal_eligible && ' · renewals'}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <button type="button" className={secondary} onClick={() => setEditing(c)}>Edit</button>
                            <button type="button" className={danger} disabled={action.busy} onClick={() => window.confirm(`Delete coupon ${c.code}?`) && action.run(() => adminSmart.deleteCoupon(c.id), 'Coupon deleted.')}>Delete</button>
                        </div>
                    </li>
                ))}
            </ul>
            {editing && <CouponForm initial={editing === 'new' ? null : editing} terms={terms} onClose={() => setEditing(null)} />}
        </section>
    );
}

function CouponForm({ initial, terms, onClose }: { initial: Coupon | null; terms: Term[]; onClose: () => void }) {
    const action = useAction();
    const str = (v: number | null | undefined) => (v ? String(v) : '');
    const [form, setForm] = useState({
        code: initial?.code ?? '', description: initial?.description ?? '', type: initial?.type ?? 'percent',
        value: str(initial?.value), max_discount: str(initial?.max_discount), min_order: str(initial?.min_order),
        valid_from: toLocalInput(initial?.valid_from ?? null), valid_to: toLocalInput(initial?.valid_to ?? null),
        usage_limit: str(initial?.usage_limit), per_user_limit: str(initial?.per_user_limit),
        applies_custom: initial?.applies_custom ?? true, applies_packages: initial?.applies_packages ?? true,
        term_keys: initial?.term_keys ?? [], stackable: initial?.stackable ?? false,
        renewal_eligible: initial?.renewal_eligible ?? false, active: initial?.active ?? true,
    });
    const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
    const num = (key: 'value' | 'max_discount' | 'min_order' | 'usage_limit' | 'per_user_limit', label: string, hint?: string) => (
        <Field label={label} hint={hint}><input type="number" min={0} step="0.01" className={input} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} /></Field>
    );

    return (
        <Modal title={initial ? `Edit ${initial.code}` : 'New coupon'} onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const body = { ...form, valid_from: fromLocalInput(form.valid_from), valid_to: fromLocalInput(form.valid_to) };
                    if (await action.run(() => adminSmart.saveCoupon(initial?.id ?? null, body), 'Saved.')) onClose();
                }}
            >
                <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Code"><input required maxLength={30} className={`${input} uppercase`} value={form.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} /></Field>
                    <Field label="Type">
                        <select className={input} value={form.type} onChange={(e) => set({ type: e.target.value as 'percent' | 'fixed' })}>
                            <option value="percent">Percent off</option><option value="fixed">₹ off</option>
                        </select>
                    </Field>
                    {num('value', form.type === 'percent' ? 'Percent' : 'Amount (₹)')}
                    {num('max_discount', 'Maximum discount (₹)', 'Optional')}
                    {num('min_order', 'Minimum order (₹)', 'Optional')}
                    {num('usage_limit', 'Total uses', 'Empty = unlimited')}
                    {num('per_user_limit', 'Uses per customer', 'Empty = unlimited')}
                    <Field label="Starts"><input type="datetime-local" className={input} value={form.valid_from} onChange={(e) => set({ valid_from: e.target.value })} /></Field>
                    <Field label="Ends"><input type="datetime-local" className={input} value={form.valid_to} onChange={(e) => set({ valid_to: e.target.value })} /></Field>
                </div>
                <TermPicker terms={terms} value={form.term_keys} onChange={(term_keys) => set({ term_keys })} />
                <div className="grid sm:grid-cols-2">
                    <Check label="Works on packages" checked={form.applies_packages} onChange={(v) => set({ applies_packages: v })} />
                    <Check label="Works on Build your own" checked={form.applies_custom} onChange={(v) => set({ applies_custom: v })} />
                    <Check label="Can be combined with other offers" checked={form.stackable} onChange={(v) => set({ stackable: v })} />
                    <Check label="Can be used on renewals" checked={form.renewal_eligible} onChange={(v) => set({ renewal_eligible: v })} />
                    <Check label="Coupon is on" checked={form.active} onChange={(v) => set({ active: v })} />
                </div>
                <Field label="Note (only admins see this)"><input maxLength={200} className={input} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
                <Message value={action.message} />
                <button type="submit" className={`w-full ${primary}`} disabled={action.busy}><Busy on={action.busy} /> Save coupon</button>
            </form>
        </Modal>
    );
}
