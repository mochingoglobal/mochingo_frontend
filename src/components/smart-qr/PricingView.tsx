'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowRight, BarChart3, Check, Minus, Plus, RefreshCw, SlidersHorizontal } from 'lucide-react';
import {
    LEVEL_INFO, SMART_LEVELS, errorText, inr, slotText, slotsFromTotal, smartApi, totalQty,
    type Catalog, type CatalogPackage,
} from '@/lib/smartQrApi';
import { useSmartCartStore } from '@/store/smartCartStore';
import { ErrorNote, Loading, Totals, btnDark, btnLight, btnLine, darkPanel, panel } from './ui';

const packagePoints = (p: CatalogPackage) => [
    `${totalQty(p.slots)} Smart QR code${totalQty(p.slots) > 1 ? 's' : ''}`,
    `Valid for ${p.term.label}`,
    'Change links any time',
    ...(p.slots.count > 0 ? [`${p.slots.count} of them with scan count`] : []),
    ...(p.slots.analytics > 0 ? [`${p.slots.analytics} of them with full analytics (day-wise and time-wise charts)`] : []),
];

export default function PricingView() {
    const router = useRouter();
    const setCart = useSmartCartStore((s) => s.setCart);
    const catalog = useQuery({ queryKey: ['smart-catalog'], queryFn: smartApi.catalog });
    const [building, setBuilding] = useState(false);

    const openBuilder = () => {
        setBuilding(true);
        requestAnimationFrame(() => document.getElementById('build-your-own')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };

    return (
        <>
            <div className="mg-fade-up flex flex-wrap items-end justify-between gap-6">
                <div className="max-w-2xl">
                    <h1 className="font-black leading-[1] tracking-tighter" style={{ fontSize: 'clamp(36px, 8vw, 68px)' }}>
                        Smart QR plans
                    </h1>
                    <p className="mt-4 max-w-lg text-base leading-relaxed text-mochingo-rich-black/65 sm:text-lg">
                        Print your QR code once and change where it opens whenever you like. Pick a package or build your own.
                    </p>
                </div>
                <Link href="/smart-qr/dashboard" className={btnLine}>My Smart QRs <ArrowRight size={16} aria-hidden /></Link>
            </div>

            <ul className="mt-8 grid gap-3 sm:grid-cols-3">
                {SMART_LEVELS.map((level) => {
                    const Icon = level === 'basic' ? RefreshCw : level === 'count' ? Check : BarChart3;
                    return (
                        <li key={level} className="flex gap-3 rounded-2xl border border-mochingo-rich-black/15 bg-white/40 p-4">
                            <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
                            <p className="text-sm leading-relaxed"><strong className="block text-base">{LEVEL_INFO[level].name}</strong>{LEVEL_INFO[level].summary}</p>
                        </li>
                    );
                })}
            </ul>

            {catalog.isPending && <Loading label="Loading plans…" />}
            {catalog.isError && <div className="mt-8"><ErrorNote>{errorText(catalog.error)}</ErrorNote></div>}
            {catalog.data && catalog.data.prices.length === 0 && catalog.data.packages.length === 0 && (
                <p className={`${panel} mt-8 text-center font-semibold`}>Smart QR plans are being set up. Please check back soon.</p>
            )}

            {catalog.data && (catalog.data.prices.length > 0 || catalog.data.packages.length > 0) && (
                <>
                    {catalog.data.auto_offers.map((o) => (
                        <p key={o.name} className="mt-6 rounded-2xl border border-dashed border-mochingo-rich-black/40 px-4 py-3 text-sm">
                            <strong>{o.name}:</strong> {o.type === 'percent' ? `${o.value}% off` : `${inr(o.value)} off`}
                            {o.min_qty > 1 && ` on ${o.min_qty} or more QR codes`}
                            {o.term_keys.length > 0 && ` for ${catalog.data.terms.filter((t) => o.term_keys.includes(t.key)).map((t) => t.label).join(', ')}`}
                            . Applied automatically.
                        </p>
                    ))}

                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {catalog.data.packages.map((p) => (
                            <article key={p.id} className={`flex flex-col ${p.popular ? darkPanel : panel}`}>
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-xl font-black tracking-tight">{p.name}</h2>
                                    {p.popular && <span className="rounded-full bg-mochingo-warm-oat px-3 py-1 text-xs font-bold text-mochingo-rich-black">Popular</span>}
                                </div>
                                {p.description && <p className="mt-2 text-sm opacity-70">{p.description}</p>}
                                <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
                                    <span className="text-4xl font-black tracking-tighter">{inr(p.price)}</span>
                                    {p.compare_at !== null && <s className="text-sm opacity-50">{inr(p.compare_at)}</s>}
                                </p>
                                <p className="mt-1 text-xs opacity-60">
                                    for {p.term.label}
                                    {catalog.data.tax.enabled && (catalog.data.tax.inclusive ? `, includes ${catalog.data.tax.name}` : `, plus ${catalog.data.tax.name}`)}
                                </p>
                                <ul className="mt-5 flex-1 space-y-2 text-sm">
                                    {packagePoints(p).map((point) => (
                                        <li key={point} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0" aria-hidden />{point}</li>
                                    ))}
                                </ul>
                                <button
                                    type="button"
                                    className={`mt-5 w-full ${p.popular ? btnLight : btnDark}`}
                                    onClick={() => {
                                        setCart({ kind: 'new', package_id: p.id });
                                        router.push('/smart-qr/checkout');
                                    }}
                                >
                                    Choose {p.name}
                                </button>
                            </article>
                        ))}

                        {/* Always the last card. */}
                        {catalog.data.prices.length > 0 && (
                            <article className="flex flex-col rounded-[28px] border-2 border-dashed border-mochingo-rich-black p-5 sm:p-7">
                                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mochingo-rich-black text-mochingo-warm-oat">
                                    <SlidersHorizontal size={20} aria-hidden />
                                </span>
                                <h2 className="mt-5 text-xl font-black tracking-tight">Build your own</h2>
                                <p className="mt-2 flex-1 text-sm leading-relaxed text-mochingo-rich-black/65">
                                    Choose how many QR codes you need, which ones count scans, and for how long.
                                </p>
                                <button type="button" onClick={openBuilder} aria-expanded={building} className={`mt-5 w-full ${btnDark}`}>
                                    Customise what you need
                                </button>
                            </article>
                        )}
                    </div>

                    {building && <Builder catalog={catalog.data} />}
                </>
            )}
        </>
    );
}

const useDebounced = <T,>(value: T, ms: number): T => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), ms);
        return () => clearTimeout(timer);
    }, [value, ms]);
    return debounced;
};

function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
    const set = (v: number) => onChange(Math.max(0, Math.min(max, Math.floor(v) || 0)));
    const round = `${btnLine} !h-11 !w-11 !px-0`;
    return (
        <div className="flex items-center gap-2">
            <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= 0} onClick={() => set(value - 1)} className={round}>
                <Minus size={16} aria-hidden />
            </button>
            <input
                type="number" inputMode="numeric" min={0} max={max} aria-label={label}
                value={value || ''} placeholder="0" onChange={(e) => set(Number(e.target.value))}
                className="h-11 w-24 rounded-xl border-[1.5px] border-mochingo-rich-black/25 bg-white text-center text-base font-bold outline-none focus:border-mochingo-rich-black"
            />
            <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + 1)} className={round}>
                <Plus size={16} aria-hidden />
            </button>
        </div>
    );
}

function Builder({ catalog }: { catalog: Catalog }) {
    const router = useRouter();
    const setCart = useSmartCartStore((s) => s.setCart);
    // Only offer terms the admin has priced.
    const terms = catalog.terms.filter((t) => catalog.prices.some((p) => p.term_key === t.key));
    const [termKey, setTermKey] = useState(terms[terms.length - 1]?.key ?? '');
    const [qty, setQty] = useState(0);
    const [wantCount, setWantCount] = useState(0);
    const [wantAnalytics, setWantAnalytics] = useState(0);
    // Features are part of the total, so lowering the total lowers them too.
    const analytics = Math.min(wantAnalytics, qty);
    const count = Math.min(wantCount, qty - analytics);
    const slots = slotsFromTotal(qty, count, analytics);

    const request = useDebounced(JSON.stringify({ kind: 'new', term_key: termKey, slots }), 300);
    const quote = useQuery({
        queryKey: ['smart-quote-public', request],
        queryFn: () => smartApi.publicQuote(JSON.parse(request)),
        enabled: totalQty(JSON.parse(request).slots) > 0,
        placeholderData: keepPreviousData,
        retry: false,
    });
    const settled = request === JSON.stringify({ kind: 'new', term_key: termKey, slots }) && !quote.isFetching;


    return (
        <section id="build-your-own" aria-labelledby="builder-title" className="mt-10 scroll-mt-24 md:scroll-mt-28">
            <h2 id="builder-title" className="text-3xl font-black tracking-tighter">Build your own</h2>
            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
                <div className={`${panel} space-y-8`}>
                    <fieldset>
                        <legend className="text-base font-black">How long should it work?</legend>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {terms.map((t) => (
                                <button
                                    key={t.key} type="button" aria-pressed={termKey === t.key} onClick={() => setTermKey(t.key)}
                                    className={termKey === t.key ? `${btnDark} !min-h-[44px]` : btnLine}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset>
                        <legend className="text-base font-black">How many QR codes do you need?</legend>
                        <p className="mt-1 text-sm text-mochingo-rich-black/60">Every code lets you change its link any time.</p>
                        <div className="mt-3">
                            <Stepper label="Total QR codes" value={qty} max={catalog.max_quantity} onChange={setQty} />
                        </div>
                    </fieldset>

                    <fieldset disabled={qty === 0} className="disabled:opacity-45">
                        <legend className="text-base font-black">{qty > 0 ? `Out of your ${qty}, how many need scan numbers?` : 'How many of them need scan numbers?'}</legend>
                        <ul className="mt-3 space-y-3">
                            {([
                                ['count', 'With scan count', LEVEL_INFO.count.summary, count, qty - analytics, setWantCount],
                                ['analytics', 'With full analytics', 'Scan count plus day-wise and time-wise charts.', analytics, qty - count, setWantAnalytics],
                            ] as const).map(([key, title, summary, value, max, set]) => (
                                <li key={key} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mochingo-rich-black/15 p-4">
                                    <div className="min-w-0 flex-1 basis-40">
                                        <p className="font-bold">{title}</p>
                                        <p className="text-sm text-mochingo-rich-black/60">{summary}</p>
                                    </div>
                                    <Stepper label={`QR codes ${title.toLowerCase()}`} value={value} max={max} onChange={set} />
                                </li>
                            ))}
                        </ul>
                        {qty > 0 && (
                            <p aria-live="polite" className="mt-3 rounded-2xl bg-mochingo-rich-black px-4 py-3 text-sm font-semibold text-mochingo-warm-oat">
                                {slotText(slots)}
                            </p>
                        )}
                    </fieldset>
                </div>

                <aside className={`${darkPanel} self-start lg:sticky lg:top-24`} aria-live="polite">
                    <h3 className="text-lg font-black">Your total</h3>
                    {qty === 0 ? (
                        <p className="mt-4 text-sm opacity-70">Add at least one QR code to see the price.</p>
                    ) : quote.isError ? (
                        <p role="alert" className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-sm">{errorText(quote.error)}</p>
                    ) : quote.data ? (
                        <div className={`mt-4 transition-opacity ${settled ? '' : 'opacity-50'}`}>
                            <Totals lines={quote.data.lines} amounts={quote.data.amounts} offerName={quote.data.offer?.name} tax={quote.data.tax} />
                            {quote.data.next_slab && (
                                <p className="mt-4 rounded-2xl border border-dashed border-mochingo-warm-oat/35 px-4 py-3 text-sm">
                                    Add {quote.data.next_slab.add} more QR code{quote.data.next_slab.add > 1 ? 's' : ''} to reach the price
                                    for {quote.data.next_slab.min_qty} or more.
                                </p>
                            )}
                        </div>
                    ) : (
                        <Loading label="Calculating…" />
                    )}
                    <button
                        type="button"
                        disabled={qty === 0 || !settled || quote.isError}
                        onClick={() => {
                            setCart({ kind: 'new', term_key: termKey, slots });
                            router.push('/smart-qr/checkout');
                        }}
                        className={`mt-6 w-full ${btnLight}`}
                    >
                        Continue to checkout
                    </button>
                    <p className="mt-3 text-center text-xs opacity-55">Coupons are added at checkout.</p>
                </aside>
            </div>
        </section>
    );
}
