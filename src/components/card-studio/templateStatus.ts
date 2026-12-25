import type { CatalogTemplate } from '@/types/card-studio.types';

export type TemplateState = 'free' | 'unlocked' | 'locked' | 'expired' | 'revoked' | 'scheduled' | 'unavailable';

/** What this customer can do with a template, from their account's subscription. */
export const templateState = (t: CatalogTemplate): TemplateState => {
    if (t.tier === 'free') return 'free';
    const s = t.subscription;
    if (s) return s.status === 'active' ? 'unlocked' : s.status;
    return t.is_enabled && t.price > 0 ? 'locked' : 'unavailable';
};

export const STATE_LABEL: Record<TemplateState, string> = {
    free: 'Free',
    unlocked: 'Unlocked',
    locked: 'Premium · Locked',
    expired: 'Expired',
    revoked: 'Access removed',
    scheduled: 'Starts soon',
    unavailable: 'Not on sale',
};

export const SOURCE_LABEL: Record<string, string> = {
    purchase: 'Paid online',
    manual_payment: 'Payment recorded by Mochingo',
    complimentary: 'Complimentary, from Mochingo',
    admin_grant: 'Granted by Mochingo',
};

export const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
