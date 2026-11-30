'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Addon, Plan, StoreFeatureKey, StoreLimitKey } from '@/types/store.types';
import { FEATURE_KEYS, FEATURE_LABELS, LIMIT_KEYS, LIMIT_LABELS } from '@/types/store.types';
import { formatMoney, friendlyError } from '@/lib/storeApi';
import { Btn, ConfirmButton, Empty, Field, Sheet, Spinner, SwitchRow, focusRing, inputCls, textareaCls, useFlash } from '@/components/store/kit';

interface PlanDraft { id?: string; name: string; description: string; price: string; duration_days: string; is_bundle: boolean; is_active: boolean; limits: Record<string, string>; features: Record<string, boolean> }
interface AddonDraft { id?: string; name: string; description: string; price: string; is_active: boolean; limits: Record<string, string>; features: StoreFeatureKey[] }

const zeroLimits = (): Record<string, string> => Object.fromEntries(LIMIT_KEYS.map((k) => [k, k === 'max_images_per_product' ? '1' : '0']));
const blankPlan = (): PlanDraft => ({ name: '', description: '', price: '', duration_days: '365', is_bundle: false, is_active: true, limits: zeroLimits(), features: Object.fromEntries(FEATURE_KEYS.map((k) => [k, false])) });
const blankAddon = (): AddonDraft => ({ name: '', description: '', price: '', is_active: true, limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, '0'])), features: [] });

export default function StorePlansPage() {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [addons, setAddons] = useState<Addon[]>([]);
    const [loading, setLoading] = useState(true);
    const [plan, setPlan] = useState<PlanDraft | null>(null);
    const [addon, setAddon] = useState<AddonDraft | null>(null);
    const [busy, setBusy] = useState(false);
    const { show, node } = useFlash();

    const load = useCallback(async () => {
        try {
            const r = await api.get('/admin/stores/plans');
            setPlans(r.data.data.plans);
            setAddons(r.data.data.addons);
        } catch (err) {
            show(friendlyError(err, 'Could not load plans.'), 'bad');
        } finally {
            setLoading(false);
        }
    }, [show]);
    useEffect(() => { load(); }, [load]);

    const guard = async (fn: () => Promise<unknown>, ok: string, close: () => void) => {
        setBusy(true);
        try {
            await fn();
            close();
            await load();
            show(ok);
        } catch (err) {
            show(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    const savePlan = () => plan && guard(() => {
        const body = { name: plan.name, description: plan.description, price: plan.price, duration_days: plan.duration_days, is_bundle: plan.is_bundle, is_active: plan.is_active, features: plan.features, limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, Number(plan.limits[k] || 0)])) };
        return plan.id ? api.patch(`/admin/stores/plans/${plan.id}`, body) : api.post('/admin/stores/plans', body);
    }, 'Plan saved', () => setPlan(null));

    const saveAddon = () => addon && guard(() => {
        const body = { name: addon.name, description: addon.description, price: addon.price, is_active: addon.is_active, enables_features: addon.features, limit_increments: Object.fromEntries(LIMIT_KEYS.map((k) => [k, Number(addon.limits[k] || 0)])) };
        return addon.id ? api.patch(`/admin/stores/addons/${addon.id}`, body) : api.post('/admin/stores/addons', body);
    }, 'Add-on saved', () => setAddon(null));

    const editPlan = (p: Plan) => setPlan({ id: p._id, name: p.name, description: p.description, price: String(p.price), duration_days: String(p.duration_days), is_bundle: p.is_bundle, is_active: p.is_active, limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, String(p.limits[k] ?? 0)])), features: { ...p.features } });
    const editAddon = (a: Addon) => setAddon({ id: a._id, name: a.name, description: a.description, price: String(a.price), is_active: a.is_active, limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, String(a.limit_increments[k as StoreLimitKey] ?? 0)])), features: [...a.enables_features] });

    return (
        <div className="mx-auto max-w-4xl pb-16">
            <Link href="/portal-x/stores" className={cn('mb-4 inline-flex h-10 items-center gap-2 rounded-full pr-3 text-sm font-semibold text-mochingo-warm-oat/70 hover:text-mochingo-warm-oat', focusRing)}><ArrowLeft className="h-4 w-4" aria-hidden /> All stores</Link>
            <h1 className="text-3xl font-bold text-mochingo-warm-oat">Plans and add-ons</h1>
            <p className="mb-6 mt-1 text-sm text-mochingo-warm-oat/55">Prices are in INR for now. Changing a plan does not affect stores that already have it.</p>

            {loading ? <Spinner /> : (
                <div className="space-y-8">
                    <section>
                        <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-bold text-mochingo-warm-oat">Plans</h2><Btn size="sm" onClick={() => setPlan(blankPlan())}><Plus className="h-4 w-4" aria-hidden /> New plan</Btn></div>
                        {plans.length === 0 ? (
                            <Empty title="No plans yet" body="Add the starter plans (Starter, Shop, Pro) to begin, or create your own." action={<Btn onClick={() => guard(() => api.post('/admin/stores/plans/seed'), 'Starter plans added', () => undefined)} busy={busy}>Add starter plans</Btn>} />
                        ) : (
                            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                                {plans.map((p) => (
                                    <li key={p._id}>
                                        <button onClick={() => editPlan(p)} className={cn('block h-full w-full rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left hover:border-mochingo-warm-oat/40', focusRing, !p.is_active && 'opacity-50')}>
                                            <div className="flex items-baseline justify-between gap-3"><span className="text-lg font-bold text-mochingo-warm-oat">{p.name}</span><span className="font-bold tabular-nums text-mochingo-warm-oat">{formatMoney(p.price, p.currency)}</span></div>
                                            <p className="mt-0.5 text-xs text-mochingo-warm-oat/50">{p.duration_days} days{p.is_bundle ? ' · Preset bundle' : ''}{!p.is_active ? ' · Hidden' : ''}</p>
                                            <p className="mt-3 text-sm text-mochingo-warm-oat/75">{p.limits.max_products} products · {p.limits.max_categories} categories · {p.limits.max_banners} banners</p>
                                            <p className="mt-1 text-xs text-mochingo-warm-oat/50">{FEATURE_KEYS.filter((k) => p.features[k]).map((k) => FEATURE_LABELS[k]).join(', ') || 'No extra features'}</p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section>
                        <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-bold text-mochingo-warm-oat">Add-ons</h2><Btn size="sm" onClick={() => setAddon(blankAddon())}><Plus className="h-4 w-4" aria-hidden /> New add-on</Btn></div>
                        {addons.length === 0 ? <Empty title="No add-ons" body="Add-ons raise a limit or switch a feature on, for a price." /> : (
                            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                                {addons.map((a) => (
                                    <li key={a._id}>
                                        <button onClick={() => editAddon(a)} className={cn('block h-full w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:border-mochingo-warm-oat/40', focusRing, !a.is_active && 'opacity-50')}>
                                            <div className="flex items-baseline justify-between gap-3"><span className="font-bold text-mochingo-warm-oat">{a.name}</span><span className="tabular-nums text-mochingo-warm-oat">{formatMoney(a.price, a.currency)}</span></div>
                                            <p className="mt-1 text-xs text-mochingo-warm-oat/55">{[...LIMIT_KEYS.filter((k) => a.limit_increments[k]).map((k) => `+${a.limit_increments[k]} ${LIMIT_LABELS[k].toLowerCase()}`), ...a.enables_features.map((f) => FEATURE_LABELS[f])].join(' · ')}</p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            )}

            <Sheet open={Boolean(plan)} onClose={() => setPlan(null)} title={plan?.id ? 'Edit plan' : 'New plan'} footer={plan && <div className="flex items-center justify-between gap-3">{plan.id ? <ConfirmButton label="Delete" confirmLabel="Tap again to delete" busy={busy} onConfirm={() => guard(() => api.delete(`/admin/stores/plans/${plan.id}`), 'Plan removed', () => setPlan(null))} /> : <span />}<Btn onClick={savePlan} busy={busy} disabled={!plan.name.trim() || plan.price === ''}>Save plan</Btn></div>}>
                {plan && (
                    <div className="space-y-4">
                        <Field label="Name"><input className={inputCls} value={plan.name} onChange={(e) => setPlan({ ...plan, name: e.target.value })} placeholder="e.g. Shop" /></Field>
                        <Field label="Short description"><textarea className={cn(textareaCls, 'min-h-16')} value={plan.description} onChange={(e) => setPlan({ ...plan, description: e.target.value })} /></Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Price (INR)"><input className={inputCls} inputMode="decimal" value={plan.price} onChange={(e) => setPlan({ ...plan, price: e.target.value.replace(/[^\d.]/g, '') })} /></Field>
                            <Field label="Days included"><input className={inputCls} inputMode="numeric" value={plan.duration_days} onChange={(e) => setPlan({ ...plan, duration_days: e.target.value.replace(/\D/g, '') })} /></Field>
                        </div>
                        <div>
                            <p className="mb-2 text-[13px] font-semibold text-mochingo-warm-oat/80">Limits</p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {LIMIT_KEYS.map((k) => <Field key={k} label={LIMIT_LABELS[k]}><input className={inputCls} inputMode="numeric" value={plan.limits[k]} onChange={(e) => setPlan({ ...plan, limits: { ...plan.limits, [k]: e.target.value.replace(/\D/g, '') } })} /></Field>)}
                            </div>
                        </div>
                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            {FEATURE_KEYS.map((k) => <SwitchRow key={k} title={FEATURE_LABELS[k]} checked={Boolean(plan.features[k])} onChange={(v) => setPlan({ ...plan, features: { ...plan.features, [k]: v } })} />)}
                        </div>
                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            <SwitchRow title="Preset bundle" description="Marks it as a ready-made package." checked={plan.is_bundle} onChange={(v) => setPlan({ ...plan, is_bundle: v })} />
                            <SwitchRow title="Available to buy" description="Hidden plans can still be assigned by admin." checked={plan.is_active} onChange={(v) => setPlan({ ...plan, is_active: v })} />
                        </div>
                    </div>
                )}
            </Sheet>

            <Sheet open={Boolean(addon)} onClose={() => setAddon(null)} title={addon?.id ? 'Edit add-on' : 'New add-on'} footer={addon && <div className="flex items-center justify-between gap-3">{addon.id ? <ConfirmButton label="Delete" confirmLabel="Tap again to delete" busy={busy} onConfirm={() => guard(() => api.delete(`/admin/stores/addons/${addon.id}`), 'Add-on deleted', () => setAddon(null))} /> : <span />}<Btn onClick={saveAddon} busy={busy} disabled={!addon.name.trim() || addon.price === ''}>Save add-on</Btn></div>}>
                {addon && (
                    <div className="space-y-4">
                        <Field label="Name"><input className={inputCls} value={addon.name} onChange={(e) => setAddon({ ...addon, name: e.target.value })} placeholder="e.g. +10 products" /></Field>
                        <Field label="Price (INR)"><input className={inputCls} inputMode="decimal" value={addon.price} onChange={(e) => setAddon({ ...addon, price: e.target.value.replace(/[^\d.]/g, '') })} /></Field>
                        <div>
                            <p className="mb-2 text-[13px] font-semibold text-mochingo-warm-oat/80">Raises limits by</p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {LIMIT_KEYS.map((k) => <Field key={k} label={LIMIT_LABELS[k]}><input className={inputCls} inputMode="numeric" value={addon.limits[k]} onChange={(e) => setAddon({ ...addon, limits: { ...addon.limits, [k]: e.target.value.replace(/\D/g, '') } })} /></Field>)}
                            </div>
                        </div>
                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            {FEATURE_KEYS.map((k) => <SwitchRow key={k} title={`Switches on: ${FEATURE_LABELS[k]}`} checked={addon.features.includes(k)} onChange={(v) => setAddon({ ...addon, features: v ? [...addon.features, k] : addon.features.filter((x) => x !== k) })} />)}
                        </div>
                        <SwitchRow title="Available to buy" checked={addon.is_active} onChange={(v) => setAddon({ ...addon, is_active: v })} />
                    </div>
                )}
            </Sheet>
            {node}
        </div>
    );
}
