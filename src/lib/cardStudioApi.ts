/** Calls for Card Studio: the customer side (Bearer token) and the admin side (cookie). */
import { isAxiosError } from 'axios';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import type { CardLink, ProfileData, TemplateSettings } from '@/types/card-design.types';
import type { OwnerShowcase, OwnerShowcaseItem } from '@/types/card-showcase.types';
import type {
    AdminEvent,
    AdminOrder,
    AdminSubscription,
    AdminTemplate,
    CardOrder,
    Catalog,
    CheckoutResult,
    DummyOutcome,
    SubscriptionInfo,
    MyCard,
} from '@/types/card-studio.types';

const data = <T>(res: { data: { data: unknown } }) => res.data.data as T;

const authed = async <T>(method: 'get' | 'post' | 'put' | 'delete', url: string, body?: unknown): Promise<T> => {
    const token = useConsumerAuthStore.getState().token;
    try {
        return data<T>(await api.request({ method, url, data: body, headers: { Authorization: `Bearer ${token}`, ...(body instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}) } }));
    } catch (err) {
        if (isAxiosError(err) && err.response?.status === 401) useConsumerAuthStore.getState().logout();
        throw err;
    }
};

/** The readable message from a failed call (the server's own wording). */
export const cardApiError = (err: unknown, fallback = 'Something went wrong. Please try again.'): string =>
    isAxiosError(err) ? ((err.response?.data as { message?: string } | undefined)?.message ?? fallback) : fallback;

export const cardApiCode = (err: unknown): string | undefined =>
    isAxiosError(err) ? (err.response?.data as { data?: { code?: string } } | undefined)?.data?.code : undefined;

/** What the editor sends. Only the template's own settings are accepted; the card's validity can never be set from here. */
export interface DesignSave {
    template_key?: string;
    theme?: Record<string, string | null>;
    images?: Record<string, string | null>;
    options?: Record<string, unknown>;
    links?: CardLink[];
    /** Changing the published template always needs the customer's confirmation. */
    confirm_publish?: boolean;
    configs?: Record<string, Omit<DesignSave, 'template_key' | 'confirm_publish' | 'configs'>>;
}

export interface OwnerDesign {
    token: string;
    /** The card's details, so the editor does not depend on the public page (which hides expired premium cards). */
    profile?: ProfileData;
    is_expired?: boolean;
    is_blocked?: boolean;
    /** What the public sees. */
    template_key: string;
    template_settings: Record<string, TemplateSettings>;
    draft_template_key: string | null;
    current_template_available?: boolean;
    unavailable_reason?: string | null;
}

export const cardStudioApi = {
    myCards: () => authed<{ cards: MyCard[] }>('get', '/card/my-cards').then((r) => r.cards),
    catalog: () => authed<Catalog>('get', '/card/templates'),
    subscriptions: () => authed<SubscriptionInfo[]>('get', '/card/subscriptions'),
    orders: () => authed<CardOrder[]>('get', '/card/orders'),
    startOrder: (key: string) => authed<CheckoutResult>('post', `/card/templates/${key}/orders`),
    dummyPay: (orderId: string, outcome: DummyOutcome, signature: string) =>
        authed<CardOrder>('post', `/card/orders/${orderId}/dummy-pay`, { outcome, signature }),
    cancelOrder: (orderId: string) => authed<CardOrder>('post', `/card/orders/${orderId}/cancel`),
    getDesign: (token: string) => authed<OwnerDesign>('get', `/card/${token}/design`),
    saveDesign: (token: string, body: DesignSave) => authed<OwnerDesign>('put', `/card/${token}/design`, body),
    /** Uploads one photo and returns its address. It is attached to the card only when the design is saved. */
    /** Deletes a template's photos for good (card and image storage). Refused for the template that is live. */
    discardPhotos: (token: string, templateKey: string, urls: string[]) => authed<{ removed: number; deleted_files: number }>('post', `/card/${token}/discard-photos`, { template_key: templateKey, urls }),
    uploadImage: async (token: string, slot: string, templateKey: string, file: Blob) => {
        const form = new FormData();
        form.append('slot', slot);
        form.append('template_key', templateKey);
        form.append('image', file, 'photo.jpg');
        const res = await authed<{ url: string }>('post', `/card/${token}/images`, form);
        return res.url;
    },
};

export type ShowcaseItemInput = Partial<Pick<OwnerShowcaseItem, 'title' | 'description' | 'category' | 'link_id' | 'price' | 'images' | 'featured' | 'visible' | 'enquiry_label' | 'enquiry_url'>>;

/** Showcase items (menu, projects...) of one card and template. Each call is saved at once; nothing waits for "Save changes". */
export const cardShowcaseApi = {
    list: (token: string, templateKey: string) => authed<OwnerShowcase>('get', `/card/${token}/showcase?template_key=${templateKey}`),
    create: (token: string, templateKey: string, body: ShowcaseItemInput) => authed<OwnerShowcaseItem>('post', `/card/${token}/showcase`, { template_key: templateKey, ...body }),
    update: (token: string, id: string, body: ShowcaseItemInput) => authed<OwnerShowcaseItem>('put', `/card/${token}/showcase/${id}`, body),
    remove: (token: string, id: string) => authed<{ deleted: boolean }>('delete', `/card/${token}/showcase/${id}`),
    reorder: (token: string, templateKey: string, ids: string[]) => authed<OwnerShowcase>('put', `/card/${token}/showcase/order`, { template_key: templateKey, ids }),
};

const A = '/admin/card-templates';
export const cardStudioAdminApi = {
    templates: async () => data<AdminTemplate[]>(await api.get(A)),
    updateTemplate: async (key: string, body: Record<string, unknown>) => data<AdminTemplate>(await api.patch(`${A}/${key}`, body)),
    subscriptions: async (params: Record<string, string | number>) =>
        data<{ subscriptions: AdminSubscription[]; total: number; stats: Record<string, number> }>(await api.get(`${A}/subscriptions`, { params })),
    subscription: async (id: string) =>
        data<AdminSubscription & { events: AdminEvent[]; orders: AdminOrder[] }>(await api.get(`${A}/subscriptions/${id}`)),
    grant: async (body: Record<string, unknown>) => data<AdminSubscription>(await api.post(`${A}/subscriptions/grant`, body)),
    setDates: async (id: string, body: Record<string, unknown>) => data<AdminSubscription>(await api.patch(`${A}/subscriptions/${id}`, body)),
    extend: async (id: string, body: Record<string, unknown>) => data<AdminSubscription>(await api.post(`${A}/subscriptions/${id}/extend`, body)),
    revoke: async (id: string, reason: string) => data<AdminSubscription>(await api.post(`${A}/subscriptions/${id}/revoke`, { reason })),
    restore: async (id: string, reason: string) => data<AdminSubscription>(await api.post(`${A}/subscriptions/${id}/restore`, { reason })),
    orders: async (params: Record<string, string | number>) => data<{ orders: AdminOrder[]; total: number }>(await api.get(`${A}/orders`, { params })),
    audit: async (params: Record<string, string | number>) => data<{ events: AdminEvent[]; total: number }>(await api.get(`${A}/audit`, { params })),
};
