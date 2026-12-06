'use client';

/** Small shared pieces for the Smart QR customer pages (brand black + off-white). */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { GoogleLogin } from '@react-oauth/google';
import { AlertCircle, Loader2, Lock, X } from 'lucide-react';
import BackButton from '@/components/site/BackButton';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { PageBackdrop } from '@/components/site/HeroBackground';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import { errorText, inr, type Amounts, type Line, type TaxInfo } from '@/lib/smartQrApi';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';

export const btnDark = `inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-mochingo-rich-black px-6 text-sm font-bold text-mochingo-warm-oat transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 ${focus}`;
export const btnLine = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-mochingo-rich-black/25 px-5 text-sm font-semibold transition-colors hover:border-mochingo-rich-black disabled:cursor-not-allowed disabled:opacity-40 ${focus}`;
export const btnLight = `inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-mochingo-warm-oat px-6 text-sm font-bold text-mochingo-rich-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ${focus}`;
export const panel = 'rounded-[28px] border border-mochingo-rich-black/15 bg-white/40 p-5 sm:p-7';
export const darkPanel = 'rounded-[28px] bg-mochingo-rich-black p-5 text-mochingo-warm-oat sm:p-7';
export const field =
    'h-12 w-full rounded-2xl border-[1.5px] border-mochingo-rich-black/25 bg-white px-4 text-base text-mochingo-rich-black outline-none transition-colors placeholder:text-mochingo-rich-black/35 focus:border-mochingo-rich-black disabled:opacity-50';

export function SmartShell({ children, wide = false, back }: {
    children: React.ReactNode;
    wide?: boolean;
    /** The "Back" button at the top of the page. */
    back: { fallback: string; fixed?: boolean; label?: string };
}) {
    return (
        <div className="bg-mochingo-warm-oat font-sans text-mochingo-rich-black selection:bg-mochingo-rich-black selection:text-mochingo-warm-oat">
            <div className="print:hidden"><SiteHeader /></div>
            <main className="relative isolate -mt-16 min-h-[80vh] overflow-x-clip md:-mt-20 print:mt-0">
                <div className="print:hidden"><PageBackdrop /></div>
                <div className={`mx-auto px-5 pb-20 pt-24 sm:px-8 sm:pt-32 lg:px-10 print:p-0 ${wide ? 'max-w-[1400px]' : 'max-w-6xl'}`}>
                    <BackButton {...back} className="mb-5" />
                    {children}
                </div>
            </main>
            <div className="print:hidden"><SiteFooter /></div>
        </div>
    );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
    return (
        <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm font-semibold opacity-70">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {label}
        </p>
    );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
    return (
        <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{children}</span>
        </p>
    );
}

/** A red message under one field. Used instead of the browser's own validation bubble, which cannot be styled. */
export function FieldError({ id, children }: { id: string; children?: React.ReactNode }) {
    if (!children) return null;
    return (
        <p id={id} role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{children}</span>
        </p>
    );
}
/** Added to an input's classes while it has an error. */
export const fieldInvalid = '!border-red-600 !bg-red-50';

const subscribeNothing = () => () => {};

/** Shows its children only to a signed-in customer; otherwise asks for Google sign-in. */
export function RequireCustomer({ title, children }: { title: string; children: React.ReactNode }) {
    const hydrated = useConsumerAuthStore((s) => s._hasHydrated);
    const token = useConsumerAuthStore((s) => s.token);
    const login = useConsumerAuthStore((s) => s.login);
    const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!mounted || !hydrated) return <Loading />;
    if (token) return <>{children}</>;

    const signIn = async (credential?: string) => {
        if (!credential) return setError('Google did not return a sign-in credential. Please try again.');
        setBusy(true);
        setError(null);
        try {
            const res = await api.post('/consumer/auth/google', { credential });
            login(res.data.data.user, res.data.data.token);
        } catch (err) {
            setError(errorText(err, 'Sign-in failed. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className={`${panel} mx-auto max-w-md text-center`}>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mochingo-rich-black text-mochingo-warm-oat">
                <Lock size={20} aria-hidden />
            </span>
            <h1 className="mt-5 text-2xl font-black tracking-tight">{title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-mochingo-rich-black/65">
                Sign in with Google. Your Smart QR codes are saved to your account.
            </p>
            <div className="mt-6 flex min-h-[44px] justify-center">
                {busy ? <Loading label="Signing you in…" /> : process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
                    <GoogleLogin
                        onSuccess={(r) => signIn(r.credential)}
                        onError={() => setError('Google sign-in failed. Please try again.')}
                        shape="pill" theme="outline" size="large" text="continue_with" width="260"
                    />
                ) : (
                    <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Google sign-in is not configured on this site yet.</p>
                )}
            </div>
            {error && <div className="mt-4 text-left"><ErrorNote>{error}</ErrorNote></div>}
        </section>
    );
}

/** Bottom sheet on phones, centred card on larger screens. */
export function Sheet({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const closeRef = useRef(onClose);
    useEffect(() => {
        closeRef.current = onClose;
    });
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        ref.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            previous?.focus?.();
        };
    }, []);
    // In a portal on <body>: the page content has its own stacking context, which would let the site header paint over the popup.
    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div
                ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
className={`flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-t-[28px] bg-mochingo-warm-oat text-mochingo-rich-black shadow-2xl outline-none sm:max-h-[calc(100dvh-3rem)] sm:rounded-[28px] ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
            >
                {/* The title stays put; only the content scrolls, so the popup fits any screen height. */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-mochingo-rich-black/10 px-6 py-4 sm:px-8">
                    <h2 className="pt-1 text-xl font-black tracking-tight">{title}</h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-mochingo-rich-black/5">
                        <X size={20} />
                    </button>
                </div>
                <div className="overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-8 sm:pb-8">{children}</div>
            </div>
        </div>,
        document.body
    );
}

/** Itemised totals, used by the cart and the invoice. */
export function Totals({ lines, amounts, offerName, couponCode, tax }: {
    lines: Line[]; amounts: Amounts; offerName?: string | null; couponCode?: string | null; tax: TaxInfo | null;
}) {
    const row = 'flex items-baseline justify-between gap-4';
    return (
        <div className="space-y-2 text-sm">
            {lines.map((l, i) => (
                <div key={i} className={row}>
                    <span>{l.label}{l.qty > 1 && <span className="opacity-60"> ({l.qty} × {inr(l.unit_price)})</span>}</span>
                    <span className="font-semibold tabular-nums">{inr(l.amount)}</span>
                </div>
            ))}
            {amounts.offer_discount > 0 && (
                <div className={row}><span>{offerName || 'Offer'}</span><span className="tabular-nums">− {inr(amounts.offer_discount)}</span></div>
            )}
            {amounts.coupon_discount > 0 && (
                <div className={row}><span>{couponCode ? `Coupon ${couponCode}` : 'Discount'}</span><span className="tabular-nums">− {inr(amounts.coupon_discount)}</span></div>
            )}
            {tax?.enabled && (
                <>
                    <div className={`${row} opacity-70`}><span>Taxable amount</span><span className="tabular-nums">{inr(amounts.taxable)}</span></div>
                    <div className={`${row} opacity-70`}>
                        <span>{tax.name} {tax.rate}%{tax.inclusive ? ' (included)' : ''}</span>
                        <span className="tabular-nums">{inr(amounts.tax)}</span>
                    </div>
                </>
            )}
            <div className={`${row} border-t border-current/20 pt-3 text-lg font-black`}>
                <span>Total</span><span className="tabular-nums">{inr(amounts.total)}</span>
            </div>
        </div>
    );
}
