'use client';

import { Printer } from 'lucide-react';
import { formatDateTime, slotText, type Order } from '@/lib/smartQrApi';
import { Totals, btnDark } from './ui';

/** Printable order record. "Print" lets the browser save it as a PDF. */
export default function Invoice({ order }: { order: Order }) {
    const tax = order.tax;
    const heading = !order.invoice_no ? 'Order summary' : tax?.enabled ? 'Tax invoice' : 'Invoice';
    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-4 flex justify-end print:hidden">
                <button type="button" onClick={() => window.print()} className={btnDark}><Printer size={16} aria-hidden /> Print or save PDF</button>
            </div>
            <article className="rounded-[28px] border border-mochingo-rich-black/15 bg-white p-6 text-black sm:p-10 print:rounded-none print:border-0 print:p-0">
                <header className="flex flex-wrap justify-between gap-6 border-b border-black/15 pb-5">
                    <div>
                        <p className="text-xl font-black">{tax?.business_name || 'Mochingo'}</p>
                        {tax?.address && <p className="mt-1 max-w-xs whitespace-pre-line text-sm text-black/65">{tax.address}</p>}
                        {tax?.enabled && tax.gstin && <p className="mt-1 text-sm">GSTIN: {tax.gstin}</p>}
                    </div>
                    <div className="text-sm sm:text-right">
                        <h1 className="text-lg font-black">{heading}</h1>
                        {order.invoice_no && <p>Invoice no. {order.invoice_no}</p>}
                        <p>Order {order.order_no}</p>
                        <p>{formatDateTime(order.paid_at ?? order.created_at)}</p>
                        <p className="capitalize">Status: {order.status}</p>
                    </div>
                </header>
                <section className="grid gap-4 py-5 text-sm sm:grid-cols-2">
                    <div>
                        <p className="font-bold">Billed to</p>
                        <p>{order.billing.company || order.billing.name}</p>
                        {order.billing.company && <p>{order.billing.name}</p>}
                        <p className="break-all">{order.billing.email}</p>
                        {order.billing.phone && <p>{order.billing.phone}</p>}
                        {order.billing.gstin && <p>GSTIN: {order.billing.gstin}</p>}
                    </div>
                    <div>
                        <p className="font-bold">Smart QR</p>
                        <p>{slotText(order.slots)}</p>
                        <p>Term: {order.term.label}</p>
                        {order.payment_mode && <p>Paid by: {order.payment_mode.replace('_', ' ')}{order.payment_mode === 'test' && ' (no money taken)'}</p>}
                        {order.payment_reference && <p className="break-all">Reference: {order.payment_reference}</p>}
                        {tax?.enabled && tax.hsn && <p>HSN/SAC: {tax.hsn}</p>}
                    </div>
                </section>
                <Totals lines={order.lines} amounts={order.amounts} offerName={order.offer?.name} couponCode={order.coupon_code} tax={tax} />
            </article>
        </div>
    );
}
