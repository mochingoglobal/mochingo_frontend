'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FlaskConical, Loader2 } from 'lucide-react';
import { ErrorNote, Loading, RequireCustomer, SmartShell, Totals, btnDark, btnLine, panel } from '@/components/smart-qr/ui';
import { errorText, inr, smartApi } from '@/lib/smartQrApi';
import { useSmartCartStore } from '@/store/smartCartStore';

/**
 * DUMMY payment screen, standing in until a payment gateway is chosen. A real gateway replaces the two test
 * buttons with its checkout; the order is then marked paid by the gateway's webhook on the server.
 */
export default function PayPage() {
    return (
        <SmartShell back={{ fallback: '/smart-qr/checkout' }}>
            <RequireCustomer title="Sign in to pay">
                <Pay />
            </RequireCustomer>
        </SmartShell>
    );
}

function Pay() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const queryClient = useQueryClient();
    const clear = useSmartCartStore((s) => s.clear);
    const order = useQuery({ queryKey: ['smart-order', id], queryFn: () => smartApi.order(id), staleTime: 0, retry: false });
    const [busy, setBusy] = useState<'success' | 'failure' | 'cancel' | null>(null);
    const [error, setError] = useState<string | null>(null);

    if (order.isPending) return <Loading />;
    if (order.isError) return <div className="mx-auto max-w-md"><ErrorNote>{errorText(order.error)}</ErrorNote></div>;
    const o = order.data;

    const act = async (what: 'success' | 'failure' | 'cancel') => {
        setBusy(what);
        setError(null);
        try {
            if (what === 'cancel') {
                await smartApi.cancelOrder(id);
                router.push('/smart-qr/checkout');
                return;
            }
            await smartApi.testPay(id, what);
            clear();
            await queryClient.invalidateQueries();
        } catch (err) {
            setError(errorText(err));
            await queryClient.invalidateQueries({ queryKey: ['smart-order', id] });
        }
        setBusy(null);
    };

    if (o.status === 'paid') {
        return (
            <section className={`${panel} mx-auto max-w-lg text-center`}>
                <CheckCircle2 className="mx-auto h-12 w-12" aria-hidden />
                <h1 className="mt-4 text-3xl font-black tracking-tighter">Payment received</h1>
                <p className="mt-2 text-sm text-mochingo-rich-black/65">Order {o.order_no}, {inr(o.amounts.total)}</p>
                {o.fulfilment_error && <div className="mt-4 text-left"><ErrorNote>We received your payment but could not update your plan. Please contact us with order {o.order_no}.</ErrorNote></div>}
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <Link href="/smart-qr/dashboard" className={btnDark}>Go to my Smart QRs</Link>
                    <Link href={`/smart-qr/orders/${o.id}`} className={btnLine}>View invoice</Link>
                </div>
            </section>
        );
    }

    if (o.status !== 'pending') {
        return (
            <section className={`${panel} mx-auto max-w-lg text-center`}>
                <h1 className="text-2xl font-black tracking-tight">This order is closed</h1>
                <Link href="/smart-qr" className={`mt-6 ${btnDark}`}>Back to plans</Link>
            </section>
        );
    }

    return (
        <section className={`${panel} mx-auto max-w-lg`}>
            <h1 className="text-3xl font-black tracking-tighter">Payment</h1>
            <p className="mt-1 text-sm text-mochingo-rich-black/60">Order {o.order_no}</p>
            <div className="mt-5"><Totals lines={o.lines} amounts={o.amounts} offerName={o.offer?.name} couponCode={o.coupon_code} tax={o.tax} /></div>

            {o.test_payments ? (
                <div className="mt-6 rounded-2xl border-2 border-dashed border-mochingo-rich-black p-4">
                    <p className="flex items-center gap-2 font-black"><FlaskConical size={18} aria-hidden /> Test payment</p>
                    <p className="mt-1 text-sm text-mochingo-rich-black/65">
                        No payment gateway is connected yet and no money is taken. Choose a result to test the order.
                    </p>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <button type="button" className={`flex-1 ${btnDark}`} disabled={!!busy} onClick={() => act('success')}>
                            {busy === 'success' && <Loader2 size={16} className="animate-spin" aria-hidden />} Simulate success
                        </button>
                        <button type="button" className={btnLine} disabled={!!busy} onClick={() => act('failure')}>Simulate failure</button>
                    </div>
                </div>
            ) : (
                <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Online payment is not available yet. Please contact us to complete this purchase.
                </p>
            )}

            {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
            <button type="button" disabled={!!busy} onClick={() => act('cancel')} className="mt-4 w-full py-2 text-sm underline underline-offset-4 opacity-70">
                Cancel this order
            </button>
        </section>
    );
}
