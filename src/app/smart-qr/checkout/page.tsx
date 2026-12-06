'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Loader2, Tag, X } from 'lucide-react';
import { ErrorNote, Loading, RequireCustomer, SmartShell, Totals, btnDark, btnLine, darkPanel, field, panel } from '@/components/smart-qr/ui';
import { LEVEL_INFO, errorText, slotText, smartApi, type Cart, type Catalog } from '@/lib/smartQrApi';
import { useSmartCartStore } from '@/store/smartCartStore';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';

const subscribeNothing = () => () => {};

export default function CheckoutPage() {
    // The cart lives in sessionStorage, which only exists in the browser.
    const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);
    const cart = useSmartCartStore((s) => s.cart);

    return (
        <SmartShell back={{ fallback: '/smart-qr' }}>
            {!mounted ? <Loading /> : !cart ? (
                <section className={`${panel} mx-auto max-w-md text-center`}>
                    <h1 className="text-2xl font-black tracking-tight">Your cart is empty</h1>
                    <Link href="/smart-qr" className={`mt-6 ${btnDark}`}>See Smart QR plans</Link>
                </section>
            ) : (
                <RequireCustomer title="Sign in to continue">
                    <Checkout cart={cart} />
                </RequireCustomer>
            )}
        </SmartShell>
    );
}

function Checkout({ cart }: { cart: Cart }) {
    const router = useRouter();
    const patchCart = useSmartCartStore((s) => s.patchCart);
    const clear = useSmartCartStore((s) => s.clear);
    const user = useConsumerAuthStore((s) => s.user);
    const catalog = useQuery({ queryKey: ['smart-catalog'], queryFn: smartApi.catalog });
    const quote = useQuery({
        queryKey: ['smart-quote', user?.id, JSON.stringify(cart)],
        queryFn: () => smartApi.quote(cart),
        placeholderData: keepPreviousData,
        retry: false,
        staleTime: 0,
    });

    const [code, setCode] = useState(cart.coupon_code ?? '');
    const [accepted, setAccepted] = useState(false);
    const [billing, setBilling] = useState({ phone: '', company: '', gstin: '' });
    const [placing, setPlacing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const q = quote.data;
    const title = cart.kind === 'renew' ? 'Renew your plan' : cart.kind === 'upgrade' ? 'Upgrade' : 'Checkout';

    const pay = async () => {
        if (!q) return;
        setPlacing(true);
        setError(null);
        try {
            const order = await smartApi.createOrder({
                ...cart,
                coupon_code: q.coupon?.code,
                accept_policy: accepted,
                expected_total: q.amounts.total,
                billing,
            });
            if (order.status === 'paid') {
                router.push('/smart-qr/dashboard');
            } else {
                router.push(`/smart-qr/pay/${order.id}`);
            }
        } catch (err) {
            setError(errorText(err));
            void quote.refetch();
            setPlacing(false);
        }
    };

    const input = (key: keyof typeof billing, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
        <label className="block text-sm font-semibold">
            {label}
            <input className={`${field} mt-1.5`} value={billing[key]} onChange={(e) => setBilling({ ...billing, [key]: e.target.value })} {...extra} />
        </label>
    );

    return (
        <>
            <h1 className="text-4xl font-black tracking-tighter sm:text-5xl">{title}</h1>
            <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
                <div className="space-y-5">
                    {cart.kind === 'renew' && catalog.data && <RenewTerms cart={cart} catalog={catalog.data} currentKey={q?.term.key} onPick={(term_key) => patchCart({ term_key })} />}

                    {q && (
                        <section className={panel}>
                            <h2 className="text-lg font-black">What you are buying</h2>
                            <p className="mt-2 text-sm leading-relaxed text-mochingo-rich-black/70">
                                {cart.kind === 'upgrade' && cart.from && cart.to
                                    ? `Upgrade from ${LEVEL_INFO[cart.from].name} to ${LEVEL_INFO[cart.to].name}. The plan's end date stays the same.`
                                    : `${slotText(q.slots)}. ${cart.kind === 'renew' ? 'Adds' : 'Valid for'} ${q.term.label}. All QR codes in one purchase expire together.`}
                            </p>
                            <Link href={cart.kind === 'new' ? '/smart-qr' : '/smart-qr/dashboard'} className={`mt-4 ${btnLine}`}>Change</Link>
                        </section>
                    )}

                    {cart.kind !== 'upgrade' && (
                        <section className={panel}>
                            <h2 className="text-lg font-black">Coupon</h2>
                            <form
                                className="mt-3 flex gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    patchCart({ coupon_code: code.trim().toUpperCase() || undefined });
                                }}
                            >
                                <input className={field} aria-label="Coupon code" placeholder="Enter a code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={30} />
                                <button type="submit" className={btnLine} disabled={!code.trim()}>Apply</button>
                            </form>
                            <div aria-live="polite">
                                {q?.coupon && (
                                    <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
                                        <Tag size={16} aria-hidden /> {q.coupon.code} applied.
                                        <button type="button" className="inline-flex items-center gap-1 underline underline-offset-4" onClick={() => { setCode(''); patchCart({ coupon_code: undefined }); }}>
                                            <X size={14} aria-hidden /> Remove
                                        </button>
                                    </p>
                                )}
                                {q?.coupon_note && <p className="mt-3 text-sm text-mochingo-rich-black/70">{q.coupon_note}</p>}
                                {q?.coupon_error && <div className="mt-3"><ErrorNote>{q.coupon_error}</ErrorNote></div>}
                            </div>
                        </section>
                    )}

                    <section className={panel}>
                        <h2 className="text-lg font-black">Billing details</h2>
                        <p className="mt-1 text-sm text-mochingo-rich-black/65">{user?.name} ({user?.email})</p>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            {input('phone', 'Phone (optional)', { type: 'tel', maxLength: 20 })}
                            {catalog.data?.tax.ask_customer_gstin && (
                                <>
                                    {input('company', 'Company name (optional)', { maxLength: 120 })}
                                    {input('gstin', 'GSTIN (optional)', { maxLength: 15, autoCapitalize: 'characters' })}
                                </>
                            )}
                        </div>
                    </section>
                </div>

                <aside className={`${darkPanel} self-start lg:sticky lg:top-24`}>
                    <h2 className="text-lg font-black">Order summary</h2>
                    <div className="mt-4" aria-live="polite">
                        {quote.isError ? (
                            <p role="alert" className="rounded-2xl bg-white/10 px-4 py-3 text-sm">{errorText(quote.error)}</p>
                        ) : q ? (
                            <div className={quote.isFetching ? 'opacity-50' : ''}>
                                <Totals lines={q.lines} amounts={q.amounts} offerName={q.offer?.name} couponCode={q.coupon?.code} tax={q.tax} />
                            </div>
                        ) : <Loading label="Calculating…" />}
                    </div>

                    <p className="mt-5 text-xs leading-relaxed opacity-65">{catalog.data?.policy_text}</p>
                    <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm">
                        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#F2EDE7]" />
                        I agree. I understand this purchase is not refundable.
                    </label>

                    {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
                    <button
                        type="button"
                        onClick={pay}
                        disabled={!q || quote.isError || quote.isFetching || !accepted || placing}
                        className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-mochingo-warm-oat px-6 text-sm font-bold text-mochingo-rich-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {placing && <Loader2 size={18} className="animate-spin" aria-hidden />}
                        {q && q.amounts.total <= 0 ? 'Complete order' : 'Continue to payment'}
                    </button>
                    <button type="button" className="mt-2 w-full py-2 text-center text-xs underline underline-offset-4 opacity-60" onClick={() => { clear(); router.push('/smart-qr'); }}>
                        Empty cart
                    </button>
                </aside>
            </div>
        </>
    );
}

function RenewTerms({ cart, catalog, currentKey, onPick }: { cart: Cart; catalog: Catalog; currentKey?: string; onPick: (key: string | undefined) => void }) {
    // The first quote (no term chosen) is the plan's own term, which renews at the original price.
    const [original, setOriginal] = useState<string | null>(null);
    if (!original && !cart.term_key && currentKey) setOriginal(currentKey);

    return (
        <section className={panel}>
            <h2 className="text-lg font-black">Renewal term</h2>
            <p className="mt-1 text-sm text-mochingo-rich-black/65">
                Your current term renews at the price you originally paid (before coupons and offers). Other terms use today&apos;s prices.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-pressed={!cart.term_key} onClick={() => onPick(undefined)} className={!cart.term_key ? `${btnDark} !min-h-[44px]` : btnLine}>
                    Same term
                </button>
                {catalog.terms.filter((t) => t.key !== original).map((t) => (
                    <button key={t.key} type="button" aria-pressed={cart.term_key === t.key} onClick={() => onPick(t.key)} className={cart.term_key === t.key ? `${btnDark} !min-h-[44px]` : btnLine}>
                        {t.label}
                    </button>
                ))}
            </div>
        </section>
    );
}
