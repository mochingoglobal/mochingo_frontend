'use client';

import { useCallback, useState } from 'react';
import type { PublicCardProfile } from '@/lib/publicCard';
import { downloadVCard } from '@/lib/vcard';

/** Save Contact and Share Card, shared by every template. Share uses the device's share sheet when it has one. */
export function useCardActions(card: PublicCardProfile) {
    const [shareOpen, setShareOpen] = useState(false);
    const saveContact = useCallback(() => downloadVCard(card), [card]);
    const share = useCallback(async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: card.name ? `${card.name} | Mochingo Digital Profile` : 'Mochingo Digital Profile',
                    text: `${card.name || 'Contact'} - ${card.role || 'Digital Profile'}`,
                    url: window.location.href,
                });
                return;
            } catch {
                // cancelled or unsupported: fall back to the dialog
            }
        }
        setShareOpen(true);
    }, [card]);
    return { saveContact, share, shareOpen, closeShare: () => setShareOpen(false) };
}
export type CardActions = ReturnType<typeof useCardActions>;
