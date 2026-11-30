'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Addon, Plan, StoreRequestRow } from '@/types/store.types';
import { FEATURE_KEYS, FEATURE_LABELS, LIMIT_KEYS, LIMIT_LABELS } from '@/types/store.types';
import { formatDate, formatMoney, friendlyError } from '@/lib/storeApi';
import { Btn, Field, Sheet, Toggle, inputCls } from './kit';
import { CurrencyPicker, ExpiryPicker, PhoneField, Select, defaultExpiryFor } from './inputs';

interface Props {
    open: boolean;
    onClose: () => void;
    /** Create from scratch, or turn a purchase request into a store. */
    request?: StoreRequestRow | null;
    onDone: (storeId: string) => void;
    flash: (text: string, tone?: 'ok' | 'bad') => void;
}

interface Form {
    name: string;
    owner_email: string;
    phone: string;
    currency: string;
    plan_id: string;
    addon_ids: string[];
    expires_at: string;
    payment_ref: string;
    amount: string;
}

const blank: Form = { name: '', owner_email: '', phone: '', currency: 'INR', plan_id: '', addon_ids: [], expires_at: '', payment_ref: '', amount: '' };

/**
 * One sheet for "New store" and "Approve request". It shows a live preview of exactly what the store will
 * get (limits, features, add-ons, end date, price) before anything is created.
 */
export default function StoreSetupSheet({ open, onClose, request, onDone, flash }: Props) {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [addons, setAddons] = useState<Addon[]>([]);
    const [f, setF] = useState<Form>(blank);
    const [busy, setBusy] = useState(false);
    const [amountTouched, setAmountTouched] = useState(false);

    useEffect(() => {
        if (!open) return;
        api.get('/admin/stores/plans')
            .then((r) => {
                const ps: Plan[] = r.data.data.plans.filter((p: Plan) => p.is_active || p._id === request?.plan_id);
                setPlans(ps);
                setAddons(r.data.data.addons.filter((a: Addon) => a.is_active));
                const plan = ps.find((p) => p._id === request?.plan_id);
                setF({
                    ...blank,
                    name: request?.business_name || '',
                    owner_email: request?.email || '',
                    phone: (request?.phone || '').replace(/\D/g, ''),
                    plan_id: request?.plan_id || '',
                    addon_ids: request?.addon_ids || [],
                    expires_at: plan ? defaultExpiryFor(plan.duration_days) : '',
                });
                setAmountTouched(false);
            })
            .catch((err) => flash(friendlyError(err), 'bad'));
    }, [open, request, flash]);

    const plan = plans.find((p) => p._id === f.plan_id);
    const picked = addons.filter((a) => f.addon_ids.includes(a._id));
    const total = (plan?.price || 0) + picked.reduce((s, a) => s + a.price, 0);

    // What the store will have: the plan plus add-ons.
    const preview = useMemo(() => {
        if (!plan) return null;
        const limits = { ...plan.limits };
        const features = { ...plan.features };
        for (const a of picked) {
            for (const k of LIMIT_KEYS) limits[k] += Number(a.limit_increments?.[k] || 0);
            for (const k of a.enables_features) features[k] = true;
        }
        return { limits, features };
    }, [plan, picked]);

    const choosePlan = (id: string) => {
        const p = plans.find((x) => x._id === id);
        setF((cur) => ({ ...cur, plan_id: id, expires_at: p ? defaultExpiryFor(p.duration_days) : cur.expires_at }));
    };

    const submit = async () => {
        setBusy(true);
        try {
            const body = {
                name: f.name,
                owner_email: f.owner_email,
                phone: f.phone,
                whatsapp: f.phone,
                currency: f.currency,
                plan_id: f.plan_id || undefined,
                addon_ids: f.addon_ids,
                expires_at: f.expires_at ? `${f.expires_at}T23:59:59` : undefined,
                payment_ref: f.payment_ref,
                amount: amountTouched && f.amount !== '' ? f.amount : undefined,
            };
            const res = request ? await api.post(`/admin/stores/requests/${request.id}/approve`, body) : await api.post('/admin/stores', body);
            flash('Store created');
            onClose();
            onDone(res.data.data.store.id);
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet
            open={open}
            onClose={() => !busy && onClose()}
            title={request ? 'Create store from request' : 'New store'}
            footer={
                <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 text-sm text-mochingo-warm-oat/60">{plan ? `Total ${formatMoney(amountTouched && f.amount !== '' ? Number(f.amount) : total, 'INR')}` : 'Choose a plan, or set it up later'}</p>
                    <Btn onClick={submit} busy={busy} disabled={!f.name.trim() || f.currency.length !== 3}>
                        Create store
                    </Btn>
                </div>
            }
        >
            <div className="space-y-5">
                {request?.message && (
                    <div className="rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4">
                        <p className="text-[13px] font-semibold text-amber-100">The customer also asked for</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-amber-50/90">{request.message}</p>
                    </div>
                )}

                <Field label="Store name" hint="The shop’s own name. The owner can change it later.">
                    <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Speed Moto Parts" autoComplete="off" />
                </Field>
                <Field label="Owner’s Gmail" hint="They sign in with this Google account to manage the store.">
                    <input className={inputCls} type="email" inputMode="email" value={f.owner_email} onChange={(e) => setF({ ...f, owner_email: e.target.value })} placeholder="owner@gmail.com" />
                </Field>
                <div>
                    <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Phone and WhatsApp</p>
                    <PhoneField value={f.phone} onChange={(v) => setF({ ...f, phone: v })} />
                </div>
                <div>
                    <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Currency for the store’s prices</p>
                    <CurrencyPicker value={f.currency} onChange={(v) => setF({ ...f, currency: v })} />
                </div>

                <div>
                    <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Plan</p>
                    <Select
                        value={f.plan_id}
                        onChange={choosePlan}
                        placeholder="No plan yet"
                        options={[{ value: '', label: 'No plan yet', hint: 'Set the plan up later' }, ...plans.map((p) => ({ value: p._id, label: p.name, hint: `${formatMoney(p.price, p.currency)} · ${p.limits.max_products} products · ${p.duration_days} days` }))]}
                    />
                </div>

                {plan && addons.length > 0 && (
                    <div>
                        <p className="mb-1 text-[13px] font-semibold text-mochingo-warm-oat/80">Add-ons</p>
                        <ul className="divide-y divide-white/8">
                            {addons.map((a) => (
                                <li key={a._id} className="flex min-h-14 items-center justify-between gap-4 py-2">
                                    <div className="min-w-0">
                                        <p className="text-[15px] font-semibold">{a.name}</p>
                                        <p className="text-xs text-mochingo-warm-oat/50">+{formatMoney(a.price, a.currency)}</p>
                                    </div>
                                    <Toggle checked={f.addon_ids.includes(a._id)} label={`Add ${a.name}`} onChange={(v) => setF((cur) => ({ ...cur, addon_ids: v ? [...cur.addon_ids, a._id] : cur.addon_ids.filter((x) => x !== a._id) }))} />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {plan && (
                    <>
                        <div>
                            <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Plan runs until</p>
                            <ExpiryPicker value={f.expires_at} onChange={(v) => setF({ ...f, expires_at: v })} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Amount received" hint={`Plan total is ${formatMoney(total, 'INR')}`}>
                                <input className={inputCls} inputMode="decimal" value={amountTouched ? f.amount : String(total)} onChange={(e) => { setAmountTouched(true); setF({ ...f, amount: e.target.value.replace(/[^\d.]/g, '') }); }} />
                            </Field>
                            <Field label="Payment reference" hint="Optional">
                                <input className={inputCls} value={f.payment_ref} onChange={(e) => setF({ ...f, payment_ref: e.target.value })} />
                            </Field>
                        </div>
                    </>
                )}

                {plan && preview && (
                    <section aria-label="What this store will get" className="rounded-2xl border border-white/12 bg-white/[0.04] p-4">
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="text-[15px] font-bold">What this store gets</h3>
                            <span className="text-xs text-mochingo-warm-oat/50">{f.expires_at ? `Until ${formatDate(`${f.expires_at}T12:00:00`)}` : ''}</span>
                        </div>
                        <p className="mt-1 text-sm text-mochingo-warm-oat/70">
                            {plan.name}
                            {picked.length > 0 && ` + ${picked.map((a) => a.name).join(', ')}`}
                        </p>
                        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                            {LIMIT_KEYS.map((k) => (
                                <div key={k} className="flex justify-between gap-3">
                                    <dt className="text-mochingo-warm-oat/60">{LIMIT_LABELS[k]}</dt>
                                    <dd className="font-semibold tabular-nums">{preview.limits[k]}</dd>
                                </div>
                            ))}
                        </dl>
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {FEATURE_KEYS.map((k) => (
                                <li key={k} className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold', preview.features[k] ? 'border-mochingo-warm-oat/40 text-mochingo-warm-oat' : 'border-white/10 text-mochingo-warm-oat/30 line-through')}>
                                    {preview.features[k] && <Check className="h-3 w-3" aria-hidden />}
                                    {FEATURE_LABELS[k]}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </Sheet>
    );
}
