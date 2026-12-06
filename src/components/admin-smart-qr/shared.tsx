'use client';

/** Admin Smart QR: API calls, types and small black / off-white form pieces. */
import { useState } from 'react';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import api from '@/lib/api';
import { errorText, type Analytics, type Licence, type Order, type PriceCell, type SmartQr, type Slots, type Term } from '@/lib/smartQrApi';

export interface AutoOffer { name: string; type: 'percent' | 'fixed'; value: number; term_keys: string[]; min_qty: number; active: boolean }

export interface Settings {
    currency: string;
    terms: Term[];
    slab_minimums: number[];
    prices: PriceCell[];
    auto_offers: AutoOffer[];
    tax: {
        enabled: boolean; name: string; rate: number; inclusive: boolean; business_name: string; gstin: string;
        address: string; hsn: string; invoice_prefix: string; ask_customer_gstin: boolean;
    };
    policy_text: string;
}

export interface Package {
    id: string; name: string; description: string; slots: Slots; term_key: string; price_mode: 'fixed' | 'discount';
    fixed_price: number; discount_percent: number; popular: boolean; active: boolean; sort: number;
}

export interface Coupon {
    id: string; code: string; description: string; type: 'percent' | 'fixed'; value: number; max_discount: number | null;
    min_order: number; valid_from: string | null; valid_to: string | null; usage_limit: number | null;
    per_user_limit: number | null; applies_custom: boolean; applies_packages: boolean; term_keys: string[];
    stackable: boolean; renewal_eligible: boolean; active: boolean; uses: number;
}

export interface Customer { id: string; name: string; email: string }
export type AdminLicence = Licence & { customer: Customer | null };
export type AdminOrder = Order & { customer?: Customer | null };

export interface LicenceDetail {
    licence: Licence;
    customer: (Customer & { has_logged_in: boolean }) | null;
    qrs: SmartQr[];
    orders: AdminOrder[];
}

export interface Paged<T> { items: T[]; page: number; limit: number; total: number }

export interface Stats {
    revenue_online: number; revenue_offline: number; orders_paid: number; active_plans: number; expiring_7_days: number;
    expired_plans: number; smart_qrs: number; scans_counted: number; orders_needing_attention: number;
}

export interface AuditEntry { id: string; admin_name: string; action: string; summary: string; created_at: string }

const BASE = '/admin/smart-qr';
const call = async <T,>(method: 'get' | 'post' | 'put' | 'patch' | 'delete', url: string, body?: unknown): Promise<T> =>
    (await api.request({ method, url: BASE + url, data: body })).data.data as T;
const query = (params: Record<string, string | number>) =>
    new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();

export const adminSmart = {
    stats: () => call<Stats>('get', '/stats'),
    settings: () => call<Settings>('get', '/settings'),
    saveSettings: (body: Partial<Settings>) => call<Settings>('put', '/settings', body),
    packages: () => call<Package[]>('get', '/packages'),
    savePackage: (id: string | null, body: unknown) => call<Package>(id ? 'put' : 'post', id ? `/packages/${id}` : '/packages', body),
    deletePackage: (id: string) => call<void>('delete', `/packages/${id}`),
    coupons: () => call<Coupon[]>('get', '/coupons'),
    saveCoupon: (id: string | null, body: unknown) => call<Coupon>(id ? 'put' : 'post', id ? `/coupons/${id}` : '/coupons', body),
    deleteCoupon: (id: string) => call<void>('delete', `/coupons/${id}`),
    orders: (p: Record<string, string | number>) => call<Paged<AdminOrder>>('get', `/orders?${query(p)}`),
    order: (id: string) => call<Order>('get', `/orders/${id}`),
    createOfflineOrder: (body: unknown) => call<{ order: Order; licence_id: string }>('post', '/orders', body),
    cancelOrder: (id: string) => call<Order>('post', `/orders/${id}/cancel`),
    licences: (p: Record<string, string | number>) => call<Paged<AdminLicence>>('get', `/licences?${query(p)}`),
    licence: (id: string) => call<LicenceDetail>('get', `/licences/${id}`),
    updateLicence: (id: string, body: unknown) => call<Licence>('patch', `/licences/${id}`, body),
    renew: (id: string, body: unknown) => call<Order>('post', `/licences/${id}/renew`, body),
    upgrade: (id: string, body: unknown) => call<Order>('post', `/licences/${id}/upgrade`, body),
    deleteExpired: (ids: string[]) => call<{ plans: number; qrs: number }>('post', '/licences/delete-expired', { ids }),
    createQr: (body: unknown) => call<SmartQr>('post', '/qrs', body),
    qr: (id: string) => call<{ qr: SmartQr; licence: Licence }>('get', `/qrs/${id}`),
    updateQr: (id: string, body: unknown) => call<SmartQr>('patch', `/qrs/${id}`, body),
    deleteQr: (id: string) => call<void>('delete', `/qrs/${id}`),
    analytics: (id: string, days: number) => call<Analytics>('get', `/qrs/${id}/analytics?days=${days}`),
    clearScans: (body: unknown) => call<{ qrs: number; timestamps_removed: number }>('post', '/scans/clear', body),
    audit: (page: number) => call<Paged<AuditEntry>>('get', `/audit?${query({ page, limit: 25 })}`),
};

const refreshAll = (client: QueryClient) => client.invalidateQueries({ queryKey: ['admin-smart'] });

/** A save / delete action: runs it, refreshes the admin data and keeps a readable result message. */
export function useAction() {
    const client = useQueryClient();
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
    const mutation = useMutation({ mutationFn: (job: () => Promise<unknown>) => job() });
    const run = async (job: () => Promise<unknown>, done: string): Promise<boolean> => {
        setMessage(null);
        try {
            await mutation.mutateAsync(job);
            setMessage({ ok: true, text: done });
            await refreshAll(client);
            return true;
        } catch (err) {
            setMessage({ ok: false, text: errorText(err) });
            return false;
        }
    };
    return { run, busy: mutation.isPending, message, setMessage };
}

export const card = 'rounded-3xl border border-mochingo-warm-oat/15 bg-mochingo-rich-black p-4 sm:p-6';
export const input =
    'h-11 w-full rounded-xl border border-mochingo-warm-oat/25 bg-black px-3 text-sm text-mochingo-warm-oat outline-none [color-scheme:dark] placeholder:text-mochingo-warm-oat/35 focus:border-mochingo-warm-oat disabled:opacity-40';
export const primary =
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-mochingo-warm-oat px-5 text-sm font-bold text-mochingo-rich-black transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40';
export const secondary =
    'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-mochingo-warm-oat/30 px-4 text-sm font-semibold text-mochingo-warm-oat transition-colors hover:border-mochingo-warm-oat disabled:cursor-not-allowed disabled:opacity-40';
export const danger =
    'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-red-400/50 px-4 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-40';
export const muted = 'text-mochingo-warm-oat/60';
export const row = 'rounded-2xl border border-mochingo-warm-oat/15 p-4';

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
    return (
        <label className="block text-sm font-semibold">
            <span className="mb-1.5 block">{label}</span>
            {children}
            {hint && <span className={`mt-1 block text-xs font-normal ${muted}`}>{hint}</span>}
        </label>
    );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
    return (
        <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#F2EDE7]" />
            {label}
        </label>
    );
}

export function Message({ value }: { value: { ok: boolean; text: string } | null }) {
    return (
        <p role="status" className={value ? `rounded-xl px-4 py-2.5 text-sm font-semibold ${value.ok ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}` : 'sr-only'}>
            {value?.text}
        </p>
    );
}

export function Busy({ on }: { on: boolean }) {
    return on ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null;
}

export function State({ query }: { query: { isPending: boolean; isError: boolean; error: unknown } }) {
    if (query.isPending) return <p className={`flex justify-center gap-2 py-10 text-sm ${muted}`}><Loader2 size={18} className="animate-spin" /> Loading…</p>;
    if (query.isError) return <Message value={{ ok: false, text: errorText(query.error) }} />;
    return null;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
            <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-mochingo-warm-oat/20 bg-mochingo-rich-black p-5 text-mochingo-warm-oat sm:rounded-3xl sm:p-7">
                <div className="mb-4 flex items-start justify-between gap-3">
                    <h2 className="text-xl font-black">{title}</h2>
                    <button type="button" autoFocus onClick={onClose} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10"><X size={20} /></button>
                </div>
                {children}
            </div>
        </div>
    );
}

export function Pager({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (p: number) => void }) {
    const pages = Math.max(1, Math.ceil(total / limit));
    if (pages <= 1) return null;
    return (
        <div className="flex items-center justify-between gap-3">
            <button type="button" className={secondary} disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
            <span className={`text-sm ${muted}`}>Page {page} of {pages}</span>
            <button type="button" className={secondary} disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
        </div>
    );
}

export interface Quantities { total: number; count: number; analytics: number }
export const quantitiesOf = (s: Slots): Quantities => ({ total: s.basic + s.count + s.analytics, count: s.count, analytics: s.analytics });
export const quantitiesValid = (q: Quantities) => q.total >= 1 && q.count + q.analytics <= q.total;

/** Total number of QR codes first; scan count and analytics are chosen out of that total. */
export function QuantityFields({ value, onChange }: { value: Quantities; onChange: (v: Quantities) => void }) {
    const basic = value.total - value.count - value.analytics;
    const number = (key: keyof Quantities, label: string) => (
        <Field label={label}>
            <input type="number" min={0} className={input} placeholder="0" value={value[key] || ''} onChange={(e) => onChange({ ...value, [key]: Math.max(0, Math.floor(Number(e.target.value)) || 0) })} />
        </Field>
    );
    return (
        <div>
            <div className="grid items-end gap-3 sm:grid-cols-3">
                {number('total', 'Total QR codes')}
                {number('count', 'Of these, with scan count')}
                {number('analytics', 'Of these, with full analytics')}
            </div>
            <p aria-live="polite" className={`mt-2 text-sm ${basic < 0 ? 'font-semibold text-red-300' : muted}`}>
                {basic < 0
                    ? 'Scan count and analytics together cannot be more than the total.'
                    : `${value.total} QR codes: ${value.count} with scan count, ${value.analytics} with full analytics, ${basic} basic.`}
            </p>
        </div>
    );
}

export const chip = (active: boolean) => (active ? `${primary} !min-h-[40px]` : secondary);

/** yyyy-mm-ddThh:mm in the browser's time, for datetime-local inputs. */
export const toLocalInput = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : '');
