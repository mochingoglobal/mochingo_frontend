'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Addon, Plan, PurchaseRow, StoreFeatureKey, StoreLimitKey, StoreView } from '@/types/store.types';
import { FEATURE_KEYS, FEATURE_LABELS, LIMIT_KEYS, LIMIT_LABELS } from '@/types/store.types';
import { formatDate, formatMoney, friendlyError, toDateInput } from '@/lib/storeApi';
import { Btn, Card, Field, Notice, Spinner, SwitchRow, UsageBar, focusRing, inputCls, useFlash } from '@/components/store/kit';
import { ExpiryPicker, Select } from '@/components/store/inputs';
import { StateBadge, actionLabel, expiryText } from '@/components/store/admin-bits';
import StoreManager from '@/components/store-manager/StoreManager';

type Tab = 'overview' | 'plan' | 'content' | 'history';

export default function AdminStoreDetail() {
    const { id } = useParams<{ id: string }>();
    const [store, setStore] = useState<StoreView | null>(null);
    const [error, setError] = useState('');
    const [tab, setTab] = useState<Tab>('overview');
    const [override, setOverride] = useState(false);
    const { show, node } = useFlash();

    const load = useCallback(async () => {
        try {
            setStore((await api.get(`/admin/stores/${id}`)).data.data.store);
            setError('');
        } catch (err) {
            setError(friendlyError(err, 'Could not load this store.'));
        }
    }, [id]);

    useEffect(() => {
        load();
    }, [load]);

    if (error) return <div className="mx-auto max-w-3xl p-6"><Notice tone="bad">{error}</Notice></div>;
    if (!store) return <Spinner />;

    return (
        <div className="mx-auto max-w-4xl pb-16">
            <Link href="/portal-x/stores" className={cn('mb-4 inline-flex h-10 items-center gap-2 rounded-full pr-3 text-sm font-semibold text-mochingo-warm-oat/70 hover:text-mochingo-warm-oat', focusRing)}>
                <ArrowLeft className="h-4 w-4" aria-hidden /> All stores
            </Link>

            <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="break-words text-3xl font-bold text-mochingo-warm-oat">{store.name}</h1>
                        <StateBadge state={store.lifecycle.state} />
                    </div>
                    <p className="mt-1 text-sm text-mochingo-warm-oat/55">
                        {store.plan_name || 'No plan'} · {expiryText(store)}
                    </p>
                </div>
                <a href={store.public_url} target="_blank" rel="noreferrer" className={cn('inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-semibold text-mochingo-warm-oat hover:bg-white/[0.05]', focusRing)}>
                    <ExternalLink className="h-4 w-4" aria-hidden /> View store
                </a>
            </header>

            <div className="mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist">
                {([['overview', 'Overview'], ['plan', 'Plan and limits'], ['content', 'Edit store'], ['history', 'History']] as const).map(([t, label]) => (
                    <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('h-11 shrink-0 rounded-full border px-5 text-sm font-semibold', focusRing, tab === t ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/12 text-mochingo-warm-oat/75')}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'overview' && <Overview store={store} reload={load} flash={show} />}
            {tab === 'plan' && <PlanTab store={store} reload={load} flash={show} />}
            {tab === 'content' && (
                <div>
                    <div className="mb-4 rounded-2xl border border-white/10 px-4">
                        <SwitchRow title="Ignore plan limits while editing" description="Lets you add more than the plan allows and use features the plan does not include. Every change is recorded." checked={override} onChange={setOverride} />
                    </div>
                    <StoreManager key={`${store.id}-${override}`} scope={{ kind: 'admin', storeId: store.id, override }} adminMode />
                </div>
            )}
            {tab === 'history' && <History store={store} />}
            {node}
        </div>
    );
}

// ─── Overview ────────────────────────────────────────────────────────────────

function Overview({ store, reload, flash }: { store: StoreView; reload: () => Promise<void>; flash: (t: string, tone?: 'ok' | 'bad') => void }) {
    const [email, setEmail] = useState(store.invited_email || '');
    const [name, setName] = useState(store.name);
    const [slug, setSlug] = useState(store.slug);
    const [date, setDate] = useState(toDateInput(store.expires_at));
    const [token, setToken] = useState('');
    const [busy, setBusy] = useState('');

    const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
        setBusy(key);
        try {
            await fn();
            await reload();
            flash(ok);
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy('');
        }
    };

    const suspended = store.status === 'suspended';

    return (
        <div className="space-y-4">
            {store.lifecycle.state === 'grace' && <Notice tone="warn">Expired on {formatDate(store.expires_at)}. The catalog stays visible until {formatDate(store.lifecycle.grace_ends_at)}, then goes offline. Data is kept until {formatDate(store.lifecycle.purge_at)}.</Notice>}
            {store.lifecycle.state === 'offline' && <Notice tone="bad">Offline. Data is kept until {formatDate(store.lifecycle.purge_at)}. Extend the plan to bring it back.</Notice>}

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Store details</h2>
                <div className="mt-4 space-y-4">
                    <Field label="Store name" hint="Shown to customers. The owner can also change it.">
                        <input className={inputCls} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <Field label="Store link" hint={`${store.public_url.replace(store.slug, '')}${slug || '…'}. Changing it breaks links and QR codes already shared.`}>
                        <input className={inputCls} value={slug} maxLength={50} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
                    </Field>
                    <Btn busy={busy === 'details'} disabled={!name.trim() || !slug.trim() || (name === store.name && slug === store.slug)} onClick={() => run('details', () => api.patch(`/admin/stores/${store.id}`, { name, slug }), 'Store details saved')}>
                        Save details
                    </Btn>
                </div>
            </Card>

            <Card>
                <h2 className="mb-4 text-lg font-bold text-mochingo-warm-oat">Usage</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                    {store.usage && (['max_products', 'max_categories', 'max_brands', 'max_filters', 'max_banners'] as StoreLimitKey[]).map((k) => <UsageBar key={k} label={LIMIT_LABELS[k]} used={store.usage![k]} limit={store.limits[k]} />)}
                </div>
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Owner</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">
                    {store.owner ? `${store.owner.name} · ${store.owner.email}` : store.invited_email ? `Waiting for ${store.invited_email} to sign in with Google` : 'No owner yet'}
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <Field label="Owner’s Gmail" className="flex-1" hint="Changing this removes the current owner’s access straight away.">
                        <input className={inputCls} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@gmail.com" />
                    </Field>
                    <Btn busy={busy === 'owner'} disabled={!email.trim() || email.trim().toLowerCase() === (store.owner?.email || store.invited_email || '')} onClick={() => run('owner', () => api.put(`/admin/stores/${store.id}/owner`, { email }), 'Owner updated')}>
                        Change owner
                    </Btn>
                </div>
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Plan runs until</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">
                    {store.expires_at ? `Currently ${formatDate(store.expires_at)}. ` : ''}Quick lengths count from the current end date while it is still in the future, otherwise from today.
                </p>
                <div className="mt-4 space-y-4">
                    <ExpiryPicker value={date} onChange={setDate} extendFrom={toDateInput(store.expires_at)} />
                    <Btn busy={busy === 'date'} disabled={!date || date === toDateInput(store.expires_at)} onClick={() => run('date', () => api.put(`/admin/stores/${store.id}/expiry`, { expires_at: `${date}T23:59:59` }), 'End date updated')}>
                        Save end date
                    </Btn>
                </div>
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">QR code</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">
                    The store always has its own link: <span className="break-all text-mochingo-warm-oat/85">{store.public_url}</span>. You can also point an existing printed dynamic QR at it.
                </p>
                <p className="mt-2 text-sm text-mochingo-warm-oat/60">{store.qr_id ? 'A dynamic QR is linked.' : 'No dynamic QR linked.'}</p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <Field label="Dynamic QR token" className="flex-1" hint="Leave empty and save to unlink.">
                        <input className={inputCls} value={token} onChange={(e) => setToken(e.target.value)} placeholder="dq_a1b2c3d4e5" />
                    </Field>
                    <Btn variant="ghost" busy={busy === 'qr'} onClick={() => run('qr', () => api.put(`/admin/stores/${store.id}/qr`, { token }), token ? 'QR linked' : 'QR unlinked')}>{token ? 'Link QR' : 'Unlink'}</Btn>
                </div>
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">{suspended ? 'Store is suspended' : 'Suspend store'}</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">{suspended ? 'Customers cannot see it and the owner cannot edit.' : 'Hides the catalog and blocks the owner from editing. Nothing is deleted.'}</p>
                <div className="mt-4">
                    <Btn variant={suspended ? 'primary' : 'danger'} busy={busy === 'status'} onClick={() => run('status', () => api.put(`/admin/stores/${store.id}/status`, { status: suspended ? 'active' : 'suspended' }), suspended ? 'Store reactivated' : 'Store suspended')}>
                        {suspended ? 'Reactivate store' : 'Suspend store'}
                    </Btn>
                </div>
            </Card>
        </div>
    );
}

// ─── Plan and limits ─────────────────────────────────────────────────────────

function PlanTab({ store, reload, flash }: { store: StoreView; reload: () => Promise<void>; flash: (t: string, tone?: 'ok' | 'bad') => void }) {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [addons, setAddons] = useState<Addon[]>([]);
    const [planId, setPlanId] = useState(store.plan_id || '');
    const [pickedAddons, setPickedAddons] = useState<string[]>([]);
    const [payRef, setPayRef] = useState('');
    const [limits, setLimits] = useState<Record<string, string>>(() => Object.fromEntries(LIMIT_KEYS.map((k) => [k, String(store.limits[k])])));
    const [features, setFeatures] = useState({ ...store.features });
    const [busy, setBusy] = useState('');

    useEffect(() => {
        api.get('/admin/stores/plans').then((r) => {
            setPlans(r.data.data.plans.filter((p: Plan) => p.is_active));
            setAddons(r.data.data.addons.filter((a: Addon) => a.is_active));
        }).catch((err) => flash(friendlyError(err), 'bad'));
    }, [flash]);

    const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
        setBusy(key);
        try {
            await fn();
            await reload();
            flash(ok);
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy('');
        }
    };

    return (
        <div className="space-y-4">
            <Card>
                <p className="text-[13px] text-mochingo-warm-oat/55">Current plan</p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4">
                    <h2 className="text-2xl font-bold text-mochingo-warm-oat">{store.plan_name || 'No plan yet'}</h2>
                    <p className="text-sm text-mochingo-warm-oat/65">{store.expires_at ? `Ends ${formatDate(store.expires_at)}` : ''}</p>
                </div>
                {store.addons.length > 0 && <p className="mt-1.5 text-sm text-mochingo-warm-oat/60">Add-ons: {store.addons.map((a) => a.name).join(', ')}</p>}
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Change plan</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">Replaces the limits and features below with the plan’s, and starts a new term from today. Use this for a renewal or an upgrade.</p>
                <div className="mt-4 space-y-4">
                    <div>
                        <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Plan</p>
                        <Select value={planId} onChange={setPlanId} placeholder="Choose a plan" options={plans.map((p) => ({ value: p._id, label: p._id === store.plan_id ? `${p.name} (current)` : p.name, hint: `${formatMoney(p.price, p.currency)} · ${p.limits.max_products} products · ${p.duration_days} days` }))} />
                    </div>
                    {planId && addons.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {addons.map((a) => {
                                const on = pickedAddons.includes(a._id);
                                return <button key={a._id} type="button" aria-pressed={on} onClick={() => setPickedAddons(on ? pickedAddons.filter((x) => x !== a._id) : [...pickedAddons, a._id])} className={cn('h-10 rounded-full border px-4 text-sm font-semibold', focusRing, on ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/15 text-mochingo-warm-oat/75')}>{a.name}</button>;
                            })}
                        </div>
                    )}
                    <Field label="Payment reference" hint="Optional"><input className={inputCls} value={payRef} onChange={(e) => setPayRef(e.target.value)} /></Field>
                    <Btn busy={busy === 'plan'} disabled={!planId} onClick={() => run('plan', () => api.put(`/admin/stores/${store.id}/plan`, { plan_id: planId, addon_ids: pickedAddons, payment_ref: payRef }), 'Plan updated')}>Apply plan</Btn>
                </div>
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Add an add-on</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">Adds to the current limits without changing the term.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                    {addons.map((a) => (
                        <Btn key={a._id} variant="ghost" size="sm" busy={busy === a._id} onClick={() => run(a._id, () => api.post(`/admin/stores/${store.id}/addons`, { addon_id: a._id }), `${a.name} added`)}>{a.name}</Btn>
                    ))}
                    {addons.length === 0 && <p className="text-sm text-mochingo-warm-oat/50">No add-ons yet. Create them under Plans.</p>}
                </div>
                {store.addons.length > 0 && <p className="mt-3 text-xs text-mochingo-warm-oat/50">Already on this store: {store.addons.map((a) => a.name).join(', ')}</p>}
            </Card>

            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Limits for this store</h2>
                <p className="mt-1 text-sm text-mochingo-warm-oat/60">These override the plan for this store only.</p>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {LIMIT_KEYS.map((k) => (
                        <Field key={k} label={LIMIT_LABELS[k]}><input className={inputCls} inputMode="numeric" value={limits[k]} onChange={(e) => setLimits({ ...limits, [k]: e.target.value.replace(/\D/g, '') })} /></Field>
                    ))}
                </div>
                <h3 className="mb-1 mt-6 text-[15px] font-bold text-mochingo-warm-oat">Features</h3>
                <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                    {FEATURE_KEYS.map((k: StoreFeatureKey) => <SwitchRow key={k} title={FEATURE_LABELS[k]} checked={features[k]} onChange={(v) => setFeatures({ ...features, [k]: v })} />)}
                </div>
                <div className="mt-5">
                    <Btn busy={busy === 'limits'} onClick={() => run('limits', () => api.put(`/admin/stores/${store.id}/limits`, { limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, Number(limits[k] || 0)])), features }), 'Limits saved')}>Save limits and features</Btn>
                </div>
            </Card>

            <Purchases rows={store.purchases || []} />
        </div>
    );
}


const KIND_LABEL: Record<PurchaseRow['kind'], string> = { initial: 'First purchase', renewal: 'Renewal', plan_change: 'Plan change', addon: 'Add-on' };

function Purchases({ rows }: { rows: PurchaseRow[] }) {
    if (rows.length === 0) {
        return (
            <Card>
                <h2 className="text-lg font-bold text-mochingo-warm-oat">Purchase history</h2>
                <p className="mt-2 text-sm text-mochingo-warm-oat/55">Nothing recorded yet. Plans and add-ons you assign show up here.</p>
            </Card>
        );
    }
    return (
        <Card>
            <h2 className="text-lg font-bold text-mochingo-warm-oat">Purchase history</h2>
            <p className="mt-1 text-sm text-mochingo-warm-oat/55">What this store bought and when, starting with the first purchase.</p>
            <ol className="mt-4 space-y-3">
                {rows.map((r) => (
                    <li key={r.id} className={cn('rounded-2xl border p-4', r.kind === 'initial' ? 'border-mochingo-warm-oat/40 bg-white/[0.05]' : 'border-white/10')}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <p className="text-[15px] font-bold text-mochingo-warm-oat">
                                {r.title}
                                <span className={cn('ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold', r.kind === 'initial' ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'bg-white/10 text-mochingo-warm-oat/75')}>{KIND_LABEL[r.kind]}</span>
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-mochingo-warm-oat">{formatMoney(r.amount, r.currency)}</p>
                        </div>
                        {r.kind !== 'addon' && r.addon_names.length > 0 && <p className="mt-1 text-sm text-mochingo-warm-oat/65">With {r.addon_names.join(', ')}</p>}
                        <p className="mt-2 text-sm text-mochingo-warm-oat/60">
                            {Object.entries(r.limits)
                                .filter(([, v]) => v)
                                .map(([k, v]) => `${r.kind === 'addon' ? '+' : ''}${v} ${(LIMIT_LABELS[k as StoreLimitKey] || k).toLowerCase()}`)
                                .join(' · ')}
                        </p>
                        {r.features.length > 0 && (
                            <p className="mt-1.5 flex flex-wrap gap-1.5">
                                {r.features.map((f) => (
                                    <span key={f} className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-mochingo-warm-oat/75">
                                        {FEATURE_LABELS[f as StoreFeatureKey] || f}
                                    </span>
                                ))}
                            </p>
                        )}
                        <p className="mt-2 text-xs text-mochingo-warm-oat/45">
                            {formatDate(r.at)} · {r.by}
                            {r.payment_ref && ` · Ref ${r.payment_ref}`}
                            {r.expires_at && ` · Runs until ${formatDate(r.expires_at)}`}
                        </p>
                    </li>
                ))}
            </ol>
        </Card>
    );
}

// ─── History ─────────────────────────────────────────────────────────────────

function History({ store }: { store: StoreView }) {
    const rows = store.audit || [];
    if (rows.length === 0) return <Notice>Nothing has changed on this store yet.</Notice>;
    return (
        <Card>
            <ul className="divide-y divide-white/8">
                {rows.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                        <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-mochingo-warm-oat">{actionLabel(a.action)}</p>
                            <p className="text-xs text-mochingo-warm-oat/50">{a.actor_kind === 'admin' ? `Admin · ${a.actor_name}` : a.actor_kind === 'owner' ? `Owner · ${a.actor_name}` : 'System'}</p>
                        </div>
                        <time className="text-xs text-mochingo-warm-oat/45" dateTime={a.at}>{new Date(a.at).toLocaleString()}</time>
                    </li>
                ))}
            </ul>
        </Card>
    );
}
