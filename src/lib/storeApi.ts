/**
 * Catalog (store) API helpers.
 * - Owners call `/consumer/stores/...` with their Google bearer token.
 * - Admin calls `/admin/stores/:id/manage/...` with the admin cookie (same endpoints, same shapes).
 */
import { isAxiosError } from 'axios';
import api from '@/lib/api';
import type { ContentKind, MediaView, StoreView } from '@/types/store.types';

export type StoreScope = { kind: 'owner'; storeId: string; token: string } | { kind: 'admin'; storeId: string; override: boolean };

export const friendlyError = (err: unknown, fallback = 'Something went wrong. Try again.'): string => {
    if (isAxiosError(err)) {
        const msg = err.response?.data?.message;
        if (err.response && err.response.status < 500 && typeof msg === 'string') return msg;
        if (!err.response) return 'We could not reach the server. Check your connection and try again.';
    }
    return fallback;
};

const unwrap = <T,>(res: { data: { data: T } }): T => res.data.data;

/** Builds a client bound to one store. */
export function storeClient(scope: StoreScope) {
    const base = scope.kind === 'owner' ? `/consumer/stores/${scope.storeId}` : `/admin/stores/${scope.storeId}/manage`;
    const config = scope.kind === 'owner' ? { headers: { Authorization: `Bearer ${scope.token}` } } : { params: scope.override ? { override: 1 } : {} };
    const withParams = (params?: Record<string, unknown>) => ({ ...config, params: { ...((config as { params?: object }).params || {}), ...(params || {}) } });

    return {
        scope,
        async detail(): Promise<StoreView> {
            return unwrap<{ store: StoreView }>(await api.get(base, config)).store;
        },
        async updateProfile(body: Record<string, unknown>): Promise<StoreView> {
            return unwrap<{ store: StoreView }>(await api.patch(`${base}/profile`, body, config)).store;
        },
        async updateEnquiry(body: Record<string, unknown>): Promise<StoreView> {
            return unwrap<{ store: StoreView }>(await api.patch(`${base}/enquiry`, body, config)).store;
        },
        async updateFilterDisplay(body: Record<string, unknown>): Promise<StoreView> {
            return unwrap<{ store: StoreView }>(await api.patch(`${base}/storefront-filters`, body, config)).store;
        },
        async list<T>(kind: ContentKind, params?: Record<string, unknown>): Promise<{ items: T[]; total: number; page: number; pages: number }> {
            return unwrap(await api.get(`${base}/${kind}`, withParams(params)));
        },
        async create<T>(kind: ContentKind, body: Record<string, unknown>): Promise<T> {
            return unwrap<{ item: T }>(await api.post(`${base}/${kind}`, body, config)).item;
        },
        async update<T>(kind: ContentKind, id: string, body: Record<string, unknown>): Promise<T> {
            return unwrap<{ item: T }>(await api.patch(`${base}/${kind}/${id}`, body, config)).item;
        },
        async remove(kind: ContentKind, id: string): Promise<void> {
            await api.delete(`${base}/${kind}/${id}`, config);
        },
        async uploadImage(file: Blob, purpose: 'product' | 'banner' | 'logo' | 'category'): Promise<MediaView> {
            const form = new FormData();
            form.append('purpose', purpose);
            form.append('image', file, 'image.jpg');
            const res = await api.post(`${base}/media`, form, { ...config, headers: { ...(config as { headers?: object }).headers, 'Content-Type': 'multipart/form-data' } });
            return unwrap<{ media: MediaView }>(res).media;
        },
        async deleteImage(mediaId: string): Promise<void> {
            await api.delete(`${base}/media/${mediaId}`, config);
        },
        async setLogo(mediaId: string | null): Promise<StoreView> {
            return unwrap<{ store: StoreView }>(await api.put(`${base}/logo`, { media_id: mediaId }, config)).store;
        },
    };
}

export type StoreClient = ReturnType<typeof storeClient>;

// ─── Images ──────────────────────────────────────────────────────────────────
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

/**
 * Shrinks a photo in the browser before upload: max 1600px on the long side, JPEG,
 * lowering quality until it fits under the 3 MB limit. Phone photos usually end up around 300 KB.
 */
export async function prepareImage(file: File, maxSide = 1600): Promise<Blob> {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Choose a JPEG, PNG or WebP image');
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser could not read this image');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();

    for (const quality of [0.85, 0.75, 0.65, 0.5]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.size <= MAX_IMAGE_BYTES) return blob;
    }
    throw new Error('This image is too large even after shrinking. Choose a smaller photo.');
}

/** Encodes a canvas as JPEG, lowering quality until it fits under the 3 MB limit. */
export async function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
    for (const quality of [0.9, 0.8, 0.7, 0.55]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.size <= MAX_IMAGE_BYTES) return blob;
    }
    throw new Error('This photo is too large even after shrinking. Choose a smaller one.');
}

// ─── Money and WhatsApp ──────────────────────────────────────────────────────
export function formatMoney(amount: number, currency: string): string {
    try {
        return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
    } catch {
        return `${currency} ${amount}`;
    }
}

/** Currencies offered in the store settings. Any valid 3-letter code also works through "Other". */
export const COMMON_CURRENCIES = ['INR', 'USD', 'AED', 'EUR', 'GBP', 'SAR', 'QAR', 'KWD', 'OMR', 'BHD', 'SGD', 'MYR', 'AUD', 'CAD', 'LKR', 'NPR', 'BDT'];

export function whatsappLink(number: string, text: string): string {
    return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

export function enquiryMessage(template: string, product: { name: string; price: number; offer_price: number | null }, currency: string, url: string): string {
    const price = formatMoney(product.offer_price ?? product.price, currency);
    return `${template.replaceAll('{product}', product.name).replaceAll('{price}', price)}\n${url}`;
}

export function formatDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** yyyy-mm-dd for <input type="date">. */
export const toDateInput = (iso: string | null | undefined): string => (iso ? new Date(iso).toISOString().slice(0, 10) : '');
