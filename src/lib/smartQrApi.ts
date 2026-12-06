/** Types and calls for Smart QR (customer side and shared with the admin pages). */
import { isAxiosError } from 'axios';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';

export const SMART_LEVELS = ['basic', 'count', 'analytics'] as const;
export type SmartLevel = (typeof SMART_LEVELS)[number];

export const LEVEL_INFO: Record<SmartLevel, { name: string; summary: string }> = {
    basic: { name: 'Basic', summary: 'Change the link any time.' },
    count: { name: 'Scan count', summary: 'Change the link and see how many scans each QR gets.' },
    analytics: { name: 'Analytics', summary: 'Scan count plus day-wise and time-wise charts.' },
};

export type Slots = Record<SmartLevel, number>;
export const NO_SLOTS: Slots = { basic: 0, count: 0, analytics: 0 };
export const totalQty = (s: Slots) => s.basic + s.count + s.analytics;
/**
 * Customers (and admins) choose a TOTAL number of QR codes, then how many of those get each feature.
 * Each code has exactly one level, so whatever is left over is Basic.
 */
export const slotsFromTotal = (total: number, count: number, analytics: number): Slots => ({
    basic: Math.max(0, total - count - analytics),
    count,
    analytics,
});

/** e.g. "50 QR codes (5 with scan count, 10 with full analytics, 35 basic)". */
/** QR codes that can still be created on a plan. */
export const freeCodes = (l: Licence) => Math.max(0, totalQty(l.slots) - totalQty(l.used));
/** Scan count / Analytics spots not in use right now (Basic has no limit of its own). */
export const freeAllowance = (l: Licence, level: SmartLevel) => (level === 'basic' ? freeCodes(l) : Math.max(0, l.slots[level] - l.used[level]));

export const slotText = (s: Slots) => {
    const total = totalQty(s);
    const parts = [
        s.count > 0 ? `${s.count} with scan count` : '',
        s.analytics > 0 ? `${s.analytics} with full analytics` : '',
        s.basic > 0 ? `${s.basic} basic` : '',
    ].filter(Boolean);
    return `${total} QR code${total === 1 ? '' : 's'} (${parts.join(', ')})`;
};

export interface Term {
    key: string;
    label: string;
    unit: 'day' | 'month' | 'year';
    value: number;
    active: boolean;
}

export interface PriceCell {
    min_qty: number;
    level: SmartLevel;
    term_key: string;
    price: number;
}

export interface CatalogPackage {
    id: string;
    name: string;
    description: string;
    slots: Slots;
    term: Term;
    popular: boolean;
    price: number;
    compare_at: number | null;
}

export interface Catalog {
    currency: string;
    terms: Term[];
    slab_minimums: number[];
    prices: PriceCell[];
    packages: CatalogPackage[];
    auto_offers: { name: string; type: 'percent' | 'fixed'; value: number; term_keys: string[]; min_qty: number }[];
    tax: { enabled: boolean; name: string; rate: number; inclusive: boolean; ask_customer_gstin: boolean };
    policy_text: string;
    test_payments: boolean;
    max_quantity: number;
}

export interface Cart {
    kind: 'new' | 'renew' | 'upgrade';
    package_id?: string;
    slots?: Slots;
    term_key?: string;
    licence_id?: string;
    from?: SmartLevel;
    to?: SmartLevel;
    qty?: number;
    qr_id?: string;
    coupon_code?: string;
}

export interface Amounts {
    list: number;
    offer_discount: number;
    coupon_discount: number;
    taxable: number;
    tax: number;
    total: number;
}

export interface TaxInfo {
    enabled: boolean;
    name: string;
    rate: number;
    inclusive: boolean;
    business_name?: string;
    gstin?: string;
    address?: string;
    hsn?: string;
}

export interface Line {
    label: string;
    level: SmartLevel | null;
    qty: number;
    unit_price: number;
    amount: number;
}

export interface Quote {
    kind: Cart['kind'];
    term: Term;
    slots: Slots;
    lines: Line[];
    amounts: Amounts;
    offer: { name: string; discount: number } | null;
    coupon: { code: string; discount: number } | null;
    coupon_error: string | null;
    coupon_note: string | null;
    tax: TaxInfo;
    slab_min: number | null;
    next_slab: { min_qty: number; add: number } | null;
}

export interface Licence {
    id: string;
    slots: Slots;
    used: Slots;
    term: Term;
    starts_at: string;
    expires_at: string;
    renewal_price: number;
    status: 'active' | 'cancelled' | 'deleted';
    expired: boolean;
    created_at: string;
}

export interface SmartQr {
    id: string;
    licence_id: string;
    token: string;
    scan_url: string;
    label: string;
    destination_url: string;
    level: SmartLevel;
    design: Record<string, unknown> | null;
    has_logo: boolean;
    logo_data_url?: string | null;
    scan_count: number | null;
    last_scanned_at: string | null;
    expires_at?: string;
    expired?: boolean;
    created_at: string;
}

export interface Order {
    id: string;
    order_no: string;
    source: 'online' | 'admin';
    kind: Cart['kind'];
    status: 'pending' | 'paid' | 'cancelled' | 'failed';
    licence_id: string | null;
    term: Term;
    slots: Slots;
    lines: Line[];
    amounts: Amounts;
    offer: Quote['offer'];
    coupon_code: string | null;
    tax: TaxInfo | null;
    billing: { name?: string; email?: string; phone?: string; company?: string; gstin?: string };
    invoice_no: string | null;
    payment_mode: string | null;
    payment_reference: string | null;
    paid_at: string | null;
    note: string;
    fulfilment_error: string | null;
    created_at: string;
    payable_until: string | null;
    test_payments?: boolean;
}

export interface Analytics {
    days: number;
    timezone: string;
    total_in_range: number;
    total_all_time: number;
    by_day: { date: string; count: number }[];
    by_hour: { hour: number; count: number }[];
}

export const inr = (n: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(n);

const IST = 'Asia/Kolkata';
export const formatDate = (iso: string) =>
    new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: IST }).format(new Date(iso));
export const formatDateTime = (iso: string) =>
    new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: IST }).format(new Date(iso));

/** "Expires in 3 days" / "Expired on …" for a plan. */
export const expiryText = (iso: string, now = Date.now()) => {
    const ms = new Date(iso).getTime() - now;
    if (ms <= 0) return `Expired on ${formatDate(iso)}`;
    const days = Math.ceil(ms / 86_400_000);
    if (days <= 1) return `Expires within a day (${formatDateTime(iso)})`;
    if (days <= 30) return `Expires in ${days} days, on ${formatDate(iso)}`;
    return `Active until ${formatDate(iso)}`;
};

export const errorText = (err: unknown, fallback = 'Something went wrong. Please try again.') => {
    if (isAxiosError(err)) {
        if (!err.response) return 'We could not reach the server. Check your connection and try again.';
        const message = err.response.data?.message;
        if (typeof message === 'string' && message) return message;
    }
    return fallback;
};

// ─── Customer calls ──────────────────────────────────────────────────────────

const data = <T>(res: { data: { data: unknown } }) => res.data.data as T;

/** A signed-in request. An expired session signs the customer out so the sign-in prompt appears. */
const authed = async <T>(method: 'get' | 'post' | 'patch', url: string, body?: unknown): Promise<T> => {
    const token = useConsumerAuthStore.getState().token;
    try {
        return data<T>(await api.request({ method, url, data: body, headers: { Authorization: `Bearer ${token}` } }));
    } catch (err) {
        if (isAxiosError(err) && err.response?.status === 401) useConsumerAuthStore.getState().logout();
        throw err;
    }
};

export const smartApi = {
    catalog: async () => data<Catalog>(await api.get('/smart-qr/catalog')),
    publicQuote: async (cart: Cart) => data<Quote>(await api.post('/smart-qr/quote', cart)),
    quote: (cart: Cart) => authed<Quote>('post', '/consumer/smart-qr/quote', cart),
    createOrder: (body: Cart & { accept_policy: boolean; expected_total: number; billing: Record<string, string> }) =>
        authed<Order>('post', '/consumer/smart-qr/orders', body),
    orders: () => authed<Order[]>('get', '/consumer/smart-qr/orders'),
    order: (id: string) => authed<Order>('get', `/consumer/smart-qr/orders/${id}`),
    cancelOrder: (id: string) => authed<Order>('post', `/consumer/smart-qr/orders/${id}/cancel`),
    testPay: (id: string, outcome: 'success' | 'failure') =>
        authed<Order>('post', `/consumer/smart-qr/orders/${id}/test-pay`, { outcome }),
    dashboard: () => authed<{ licences: Licence[]; qrs: SmartQr[] }>('get', '/consumer/smart-qr/dashboard'),
    createQrs: (body: { licence_id: string; count: number; name_prefix?: string; destination_url?: string; start_number?: number; destinations?: string[] }) =>
        authed<SmartQr[]>('post', '/consumer/smart-qr/qrs/bulk', body),
    setQrLevel: (id: string, level: SmartLevel) => authed<SmartQr & { licence: Licence }>('patch', `/consumer/smart-qr/qrs/${id}`, { level }),
    createQr: (body: { licence_id: string; level: SmartLevel; label: string; destination_url: string }) =>
        authed<SmartQr>('post', '/consumer/smart-qr/qrs', body),
    qr: (id: string) => authed<{ qr: SmartQr; licence: Licence }>('get', `/consumer/smart-qr/qrs/${id}`),
    updateQr: (id: string, body: Record<string, unknown>) => authed<SmartQr>('patch', `/consumer/smart-qr/qrs/${id}`, body),
    analytics: (id: string, days: number) => authed<Analytics>('get', `/consumer/smart-qr/qrs/${id}/analytics?days=${days}`),
};
