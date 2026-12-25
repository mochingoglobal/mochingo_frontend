'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cardApiError, cardStudioApi } from '@/lib/cardStudioApi';
import type { CatalogTemplate, CheckoutResult, DummyOutcome } from '@/types/card-studio.types';
import Modal from './Modal';

/**
 * Subscribe to or renew a template. Creates the order when opened. The simulated-payment buttons appear only
 * while the server reports dummy payments (development and test); otherwise it says online payment is unavailable.
 */
export default function PurchaseDialog({ template, dummyPayments, onClose, onPaid }: { template: CatalogTemplate; dummyPayments: boolean; onClose: () => void; onPaid: (message: string) => void }) {
    const qc = useQueryClient();
    const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
    const [error, setError] = useState('');
    const started = useRef(false);

    const create = useMutation({
        mutationFn: () => cardStudioApi.startOrder(template.key),
        onSuccess: setCheckout,
        onError: (e) => setError(cardApiError(e)),
    });
    const { mutate: createOrder } = create;
    useEffect(() => {
        if (started.current) return; // one order per opening, even when React runs effects twice in development
        started.current = true;
        createOrder();
    }, [createOrder]);
    const pay = useMutation({
        mutationFn: (outcome: DummyOutcome) => {
            const signature = (checkout!.checkout as { signature?: string }).signature ?? '';
            return cardStudioApi.dummyPay(checkout!.order.id, outcome, signature).then((order) => ({ order, outcome }));
        },
        onSuccess: ({ order, outcome }) => {
            if (outcome === 'failed') return setError('The payment failed. You can try again.');
            qc.invalidateQueries({ queryKey: ['card-studio-catalog'] });
            qc.invalidateQueries({ queryKey: ['card-studio-my-cards'] });
            onPaid(order.status === 'paid' ? `Payment successful. ${template.name} is active for one year.` : 'The payment was cancelled.');
        },
        onError: (e) => setError(cardApiError(e)),
    });
    const close = () => {
        if (checkout) cardStudioApi.cancelOrder(checkout.order.id).catch(() => undefined);
        onClose();
    };

    const renewal = template.subscription !== null;
    return (
        <Modal title={`${renewal ? 'Renew' : 'Subscribe to'} ${template.name}`} onClose={close}>
            {!checkout && !error && <p className="text-sm">Preparing your order…</p>}
            {checkout && (
                <div className="space-y-3">
                    <p className="text-sm">₹{checkout.order.amount} for one year · order {checkout.order.order_no}</p>
                    {renewal && <p className="text-xs opacity-70">Renewing early adds a year to your current expiry date.</p>}
                    {dummyPayments ? (
                        <>
                            <p className="text-xs bg-amber-50 text-amber-800 rounded-lg p-2">Test payment (development only). No money moves. Choose a result to simulate.</p>
                            <div className="grid grid-cols-3 gap-2">
                                <button disabled={pay.isPending} onClick={() => pay.mutate('success')} className="h-11 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">Success</button>
                                <button disabled={pay.isPending} onClick={() => pay.mutate('failed')} className="h-11 rounded-xl bg-red-600 text-white text-xs font-bold disabled:opacity-50">Fail</button>
                                <button disabled={pay.isPending} onClick={() => pay.mutate('cancelled')} className="h-11 rounded-xl border text-xs font-bold disabled:opacity-50">Cancel</button>
                            </div>
                        </>
                    ) : (
                        <p className="text-sm">Online payment is not available yet.</p>
                    )}
                </div>
            )}
            {error && <p className="text-sm text-red-600 font-medium mt-3">{error}</p>}
        </Modal>
    );
}
