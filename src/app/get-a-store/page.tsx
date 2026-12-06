'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import BackButton from '@/components/site/BackButton';
import { GoogleLogin } from '@react-oauth/google';
import { Check, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import type { Addon, Plan } from '@/types/store.types';
import { FEATURE_LABELS, LIMIT_LABELS, type StoreFeatureKey, type StoreLimitKey } from '@/types/store.types';
import { formatMoney, friendlyError } from '@/lib/storeApi';
import { Btn, Sheet, Toggle, focusRing, inputCls, textareaCls } from '@/components/store/kit';

/** What a plan gives, as short plain lines. Only things the plan includes are listed. */
function includedLines(p: Plan): string[] {
    const l = p.limits;
    const f = p.features;
    const lines = [`${l.max_products} products`, `${l.max_categories} categories`, `${l.max_brands} brands`];
    if (f.custom_filters) lines.push(`${l.max_filters} custom filters`);
    if (f.banners) lines.push(`${l.max_banners} offer banners`);
    if (f.multi_images) lines.push(`Up to ${l.max_images_per_product} photos per product`);
    if (f.popup_banner) lines.push('Popup banner on scan');
    if (f.whatsapp_enquiry) lines.push('WhatsApp enquiry button');
    if (f.offer_price) lines.push('Offer prices');
    return lines;
}

/** What an add-on changes, in plain words. Parts that just repeat the add-on's name are dropped. */
function addonEffect(a: Addon): string {
    const parts = (Object.keys(a.limit_increments) as StoreLimitKey[])
        .filter((k) => a.limit_increments[k])
        .map((k) => {
            const n = a.limit_increments[k] as number;
            const label = LIMIT_LABELS[k].toLowerCase();
            return `+${n} ${n === 1 && label.endsWith('s') ? label.slice(0, -1) : label}`;
        });
    const feats = a.enables_features.map((k: StoreFeatureKey) => FEATURE_LABELS[k]);
    const name = a.name.trim().toLowerCase();
    return [...parts, ...feats].filter((p) => p.toLowerCase() !== name).join(' · ');
}

const termText = (days: number): string => {
    if (days >= 365) {
        const y = Math.round(days / 365);
        return `${y} year${y === 1 ? '' : 's'}`;
    }
    return `${days} days`;
};

export default function GetAStorePage() {
    const { user, token, isAuthenticated, login, logout, _hasHydrated } = useConsumerAuthStore();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [addons, setAddons] = useState<Addon[]>([]);
    const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [selected, setSelected] = useState<Plan | null>(null);
    const [picked, setPicked] = useState<string[]>([]);
    const [note, setNote] = useState('');
    const [storeName, setStoreName] = useState('');
    const [phase, setPhase] = useState<'review' | 'working' | 'redirecting'>('review');
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/store/plans')
            .then((r) => {
                setPlans(r.data.data.plans);
                setAddons(r.data.data.addons);
                setState('ready');
            })
            .catch(() => setState('error'));
    }, []);

    // The middle plan is the recommended one; with fewer than three, the first preset bundle.
    const featuredId = useMemo(() => {
        if (plans.length >= 3) return plans[Math.floor(plans.length / 2)]._id;
        return plans.find((p) => p.is_bundle)?._id || '';
    }, [plans]);

    const total = useMemo(
        () => (selected?.price || 0) + addons.filter((a) => picked.includes(a._id)).reduce((s, a) => s + a.price, 0),
        [selected, addons, picked]
    );

    const open = (p: Plan) => {
        setSelected(p);
        setPicked([]);
        setNote('');
        setStoreName(user?.business || '');
        setPhase('review');
        setError('');
    };
    const close = () => {
        if (phase === 'working' || phase === 'redirecting') return;
        setSelected(null);
    };

    /** Saves the request, then goes straight to WhatsApp with the same details. */
    const placeRequest = async (bearer: string) => {
        if (!selected) return;
        setPhase('working');
        setError('');
        try {
            const res = await api.post('/store/requests', { plan_id: selected._id, addon_ids: picked, message: note.trim(), store_name: storeName.trim() }, { headers: { Authorization: `Bearer ${bearer}` } });
            const { whatsapp_url } = res.data.data as { whatsapp_url: string | null };
            if (!whatsapp_url) throw new Error('missing-whatsapp');
            setPhase('redirecting');
            window.location.assign(whatsapp_url);
        } catch (err) {
            const status = (err as { response?: { status?: number } })?.response?.status;
            if (status === 401) {
                logout();
                setError('Your sign-in expired. Continue with Google again.');
            } else if (err instanceof Error && err.message === 'missing-whatsapp') {
                setError('Your request is saved, but we could not open WhatsApp. Please try again in a moment.');
            } else {
                setError(friendlyError(err));
            }
            setPhase('review');
        }
    };

    const onGoogle = async (credential?: string) => {
        if (!credential) return;
        setPhase('working');
        setError('');
        try {
            const res = await api.post('/consumer/auth/google', { credential });
            const { user: u, token: t } = res.data.data;
            login(u, t);
            await placeRequest(t);
        } catch (err) {
            setError(friendlyError(err, 'Google sign-in failed. Try again.'));
            setPhase('review');
        }
    };

    const signedIn = _hasHydrated && isAuthenticated && !!token;

    return (
        <main className="min-h-dvh bg-mochingo-rich-black text-mochingo-warm-oat">
            <div className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
                <header className="flex items-center justify-between py-6">
                    <div className="flex items-center gap-3">
                        <BackButton fallback="/" />
                        <Link href="/" className={cn('rounded-lg text-lg font-bold tracking-tight', focusRing)}>
                            Mochingo
                        </Link>
                    </div>
                    {signedIn && (
                        <Link href="/manage" className={cn('inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-sm font-semibold hover:bg-white/[0.06]', focusRing)}>
                            Manage your store
                        </Link>
                    )}
                </header>

                <section className="pb-12 pt-10 sm:pb-16 sm:pt-16">
                    <h1 className="max-w-3xl text-[2.6rem] font-bold leading-[1.05] tracking-tight sm:text-6xl">Your shop’s catalog, one scan away.</h1>
                    <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-mochingo-warm-oat/65">
                        Customers scan a QR code and see what is in stock and what it costs. They filter by price and brand. You update everything from your phone.
                    </p>
                </section>

                {state === 'loading' && <PlanSkeleton />}
                {state === 'error' && (
                    <p role="alert" className="rounded-2xl border border-white/12 px-5 py-6 text-sm">
                        We could not load the plans. Refresh the page to try again.
                    </p>
                )}
                {state === 'ready' && plans.length === 0 && <p className="rounded-2xl border border-white/12 px-5 py-6 text-sm text-mochingo-warm-oat/70">Plans are not published yet. Please check back soon.</p>}

                {state === 'ready' && plans.length > 0 && (
                    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-4">
                        {plans.map((p) => {
                            const featured = p._id === featuredId;
                            const monthly = Math.round(p.price / Math.max(1, p.duration_days / 30));
                            return (
                                <li key={p._id} className="flex">
                                    <article
                                        className={cn(
                                            'flex w-full flex-col rounded-[28px] p-7',
                                            'border',
                                            featured ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/14 bg-white/[0.02]'
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <h2 className="text-2xl font-bold tracking-tight">{p.name}</h2>
                                            {featured && <span className="rounded-full bg-mochingo-rich-black px-3 py-1 text-xs font-bold text-mochingo-warm-oat">Recommended</span>}
                                        </div>
                                        {p.description && <p className={cn('mt-2 min-h-[2.75rem] text-[15px] leading-snug', featured ? 'text-mochingo-rich-black/70' : 'text-mochingo-warm-oat/60')}>{p.description}</p>}

                                        <p className="mt-6 flex items-baseline gap-2">
                                            <span className="text-5xl font-bold tabular-nums tracking-tight">{formatMoney(p.price, p.currency)}</span>
                                        </p>
                                        <p className={cn('mt-1.5 text-sm', featured ? 'text-mochingo-rich-black/65' : 'text-mochingo-warm-oat/55')}>
                                            for {termText(p.duration_days)}
                                            {p.price > 0 && ` · about ${formatMoney(monthly, p.currency)} a month`}
                                        </p>

                                        <button
                                            onClick={() => open(p)}
                                            className={cn(
                                                'mt-7 h-12 w-full rounded-full text-[15px] font-bold transition-colors',
                                                featured
                                                    ? 'bg-mochingo-rich-black text-mochingo-warm-oat hover:bg-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black'
                                                    : cn('border border-mochingo-warm-oat/60 hover:bg-mochingo-warm-oat hover:text-mochingo-rich-black', focusRing)
                                            )}
                                        >
                                            Purchase {p.name}
                                        </button>

                                        <ul className={cn('mt-7 space-y-2.5 border-t pt-6 text-[15px]', featured ? 'border-mochingo-rich-black/15' : 'border-white/12')}>
                                            {includedLines(p).map((line) => (
                                                <li key={line} className="flex items-start gap-2.5">
                                                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                                                    <span>{line}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </article>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {state === 'ready' && plans.length > 0 && (
                    <div className="mt-14 grid gap-8 border-t border-white/10 pt-10 text-[15px] leading-relaxed text-mochingo-warm-oat/65 sm:grid-cols-3">
                        <p>
                            <strong className="block text-mochingo-warm-oat">Pay on WhatsApp</strong>
                            After you confirm, we open WhatsApp with your plan. You pay us there. Online payment is coming soon.
                        </p>
                        <p>
                            <strong className="block text-mochingo-warm-oat">We set it up</strong>
                            Once payment is confirmed we create your store, with your limits and features, and link it to your Google account.
                        </p>
                        <p>
                            <strong className="block text-mochingo-warm-oat">Run it from your phone</strong>
                            Sign in with Google to change prices, mark items out of stock and post offers. Prices above are in INR.
                        </p>
                    </div>
                )}
            </div>

            <Sheet
                open={Boolean(selected)}
                onClose={close}
                title={selected ? `${selected.name} plan` : ''}
                footer={
                    selected && (
                        <div>
                            {error && (
                                <p role="alert" className="mb-3 text-sm font-semibold text-red-300">
                                    {error}
                                </p>
                            )}
                            {phase === 'redirecting' ? (
                                <p className="flex items-center justify-center gap-2 py-2 text-sm font-semibold" role="status">
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Request saved. Opening WhatsApp…
                                </p>
                            ) : !_hasHydrated ? null : !storeName.trim() ? (
                                <p className="py-2 text-center text-sm text-mochingo-warm-oat/60">Enter your store name above to continue.</p>
                            ) : signedIn ? (
                                <div className="space-y-3">
                                    <p className="text-center text-[13px] text-mochingo-warm-oat/55">
                                        Signed in as {user?.email}.{' '}
                                        <button className="underline" onClick={logout}>
                                            Use another account
                                        </button>
                                    </p>
                                    <Btn className="w-full" busy={phase === 'working'} onClick={() => token && placeRequest(token)}>
                                        Confirm purchase · {formatMoney(total, selected.currency)}
                                    </Btn>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-center text-[13px] text-mochingo-warm-oat/55">Sign in with Google so we know who to set the store up for.</p>
                                    <div className={cn('flex min-h-11 justify-center', phase === 'working' && 'pointer-events-none opacity-50')}>
                                        <GoogleLogin onSuccess={(r) => onGoogle(r.credential)} onError={() => setError('Google sign-in did not finish. Try again.')} theme="filled_black" shape="pill" size="large" text="continue_with" width="300" />
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                }
            >
                {selected && (
                    <div className="space-y-7">
                        <div>
                            <p className="text-4xl font-bold tabular-nums tracking-tight">{formatMoney(selected.price, selected.currency)}</p>
                            <p className="mt-1 text-sm text-mochingo-warm-oat/55">for {termText(selected.duration_days)}</p>
                        </div>

                        <section aria-label="What is included">
                            <h3 className="mb-3 text-[15px] font-bold">Included</h3>
                            <ul className="grid gap-x-6 gap-y-2 text-[15px] text-mochingo-warm-oat/85 sm:grid-cols-2">
                                {includedLines(selected).map((line) => (
                                    <li key={line} className="flex items-start gap-2.5">
                                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-mochingo-warm-oat/60" aria-hidden />
                                        {line}
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {addons.length > 0 && (
                            <section aria-label="Add-ons">
                                <h3 className="mb-1 text-[15px] font-bold">Add what you need</h3>
                                <ul className="divide-y divide-white/10">
                                    {addons.map((a) => {
                                        const on = picked.includes(a._id);
                                        return (
                                            <li key={a._id} className="flex min-h-16 items-center justify-between gap-4 py-3">
                                                <div className="min-w-0">
                                                    <p className="text-[15px] font-semibold">{a.name}</p>
                                                    {(a.description || addonEffect(a)) && <p className="mt-0.5 text-[13px] leading-snug text-mochingo-warm-oat/50">{a.description || addonEffect(a)}</p>}
                                                </div>
                                                <div className="flex shrink-0 items-center gap-3">
                                                    <span className="text-sm font-semibold tabular-nums text-mochingo-warm-oat/80">+{formatMoney(a.price, a.currency)}</span>
                                                    <Toggle checked={on} label={`Add ${a.name}`} onChange={(v) => setPicked((cur) => (v ? [...cur, a._id] : cur.filter((x) => x !== a._id)))} disabled={phase !== 'review'} />
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        )}

                        <section aria-label="Store name">
                            <label htmlFor="store-name" className="text-[15px] font-bold">
                                Your store name
                            </label>
                            <p className="mb-2.5 mt-1 text-[13px] leading-relaxed text-mochingo-warm-oat/55">The name of your shop or business. You can change it later.</p>
                            <input
                                id="store-name"
                                className={inputCls}
                                value={storeName}
                                maxLength={100}
                                disabled={phase !== 'review'}
                                onChange={(e) => setStoreName(e.target.value)}
                                placeholder="e.g. Speed Moto Parts"
                                autoComplete="organization"
                            />
                        </section>

                        <section aria-label="Custom requirement">
                            <label htmlFor="custom-requirement" className="text-[15px] font-bold">
                                Need something else?
                            </label>
                            <p className="mb-2.5 mt-1 text-[13px] leading-relaxed text-mochingo-warm-oat/55">
                                Tell us what you need that is not listed. We will get back to you with a quote that fits it.
                            </p>
                            <textarea
                                id="custom-requirement"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                maxLength={500}
                                disabled={phase !== 'review'}
                                placeholder="For example: 300 products, a bilingual catalog, or help adding my stock"
                                className={cn(textareaCls, 'min-h-24')}
                            />
                            <p className="mt-1.5 text-right text-xs tabular-nums text-mochingo-warm-oat/40">{note.length} / 500</p>
                        </section>

                        <section aria-label="Order summary" className="rounded-2xl bg-white/[0.05] p-4 text-[15px]">
                            <dl className="space-y-2">
                                <div className="flex justify-between gap-4">
                                    <dt className="text-mochingo-warm-oat/70">{selected.name} plan</dt>
                                    <dd className="tabular-nums">{formatMoney(selected.price, selected.currency)}</dd>
                                </div>
                                {addons.filter((a) => picked.includes(a._id)).map((a) => (
                                    <div key={a._id} className="flex justify-between gap-4">
                                        <dt className="text-mochingo-warm-oat/70">{a.name}</dt>
                                        <dd className="tabular-nums">{formatMoney(a.price, a.currency)}</dd>
                                    </div>
                                ))}
                                {note.trim() && (
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-mochingo-warm-oat/70">Custom requirement</dt>
                                        <dd className="text-mochingo-warm-oat/70">Quoted separately</dd>
                                    </div>
                                )}
                                <div className="flex justify-between gap-4 border-t border-white/12 pt-3 text-lg font-bold">
                                    <dt>Total</dt>
                                    <dd className="tabular-nums">{formatMoney(total, selected.currency)}</dd>
                                </div>
                            </dl>
                        </section>

                    </div>
                )}
            </Sheet>
        </main>
    );
}

function PlanSkeleton() {
    return (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-4" role="status" aria-label="Loading plans">
            {[0, 1, 2].map((i) => (
                <div key={i} className="h-[480px] animate-pulse rounded-[28px] border border-white/10 bg-white/[0.03]" />
            ))}
        </div>
    );
}
