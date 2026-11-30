'use client';

import type { StoreState, StoreView } from '@/types/store.types';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/storeApi';

const STATE_LABEL: Record<StoreState, string> = {
    draft: 'Not started',
    active: 'Active',
    grace: 'Expired, still visible',
    offline: 'Offline',
    purge_due: 'Ready to delete',
    suspended: 'Suspended',
};

export function StateBadge({ state }: { state: StoreState }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold',
                state === 'active' && 'border-mochingo-warm-oat/40 bg-mochingo-warm-oat text-mochingo-rich-black',
                state === 'grace' && 'border-amber-300/50 text-amber-200',
                (state === 'offline' || state === 'purge_due' || state === 'suspended') && 'border-red-400/50 text-red-300',
                state === 'draft' && 'border-white/20 text-mochingo-warm-oat/60'
            )}
        >
            {STATE_LABEL[state]}
        </span>
    );
}

export const expiryText = (s: Pick<StoreView, 'lifecycle' | 'expires_at'>): string => {
    if (!s.expires_at) return 'Not started';
    const d = s.lifecycle.days_left;
    if (d === null) return formatDate(s.expires_at);
    if (d >= 0) return `${d} day${d === 1 ? '' : 's'} left · ${formatDate(s.expires_at)}`;
    return `Ended ${formatDate(s.expires_at)}`;
};

export const ACTION_LABEL: Record<string, string> = {
    store_created: 'Store created',
    profile_updated: 'Store details changed',
    plan_changed: 'Plan changed',
    addon_added: 'Add-on added',
    limits_overridden: 'Limits or features changed',
    expiry_changed: 'Expiry changed',
    suspended: 'Suspended',
    reactivated: 'Reactivated',
    owner_transferred: 'Owner changed',
    qr_linked: 'QR linked',
    qr_unlinked: 'QR unlinked',
    logo_changed: 'Logo changed',
    enquiry_settings_updated: 'Enquiry settings changed',
};

export const actionLabel = (a: string): string => {
    if (ACTION_LABEL[a]) return ACTION_LABEL[a];
    const [kind, verb] = a.split('_');
    return `${kind[0].toUpperCase()}${kind.slice(1)} ${verb ?? 'changed'}`;
};
