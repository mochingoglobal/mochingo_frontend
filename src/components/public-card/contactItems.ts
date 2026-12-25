import type { PublicCardProfile } from '@/lib/publicCard';
import { instagramHandle, withProtocol } from '@/lib/vcard';

export interface ContactItem {
    kind: 'phone' | 'email' | 'website' | 'location' | 'instagram';
    label: string;
    href: string;
    external: boolean;
}

/** The contact rows of a card, in display order. Shared by every template so links behave identically. */
export function contactItems(card: PublicCardProfile): ContactItem[] {
    const items: ContactItem[] = [];
    if (card.mobile_number) items.push({ kind: 'phone', label: card.mobile_number, href: `tel:${card.mobile_number.replace(/\s+/g, '')}`, external: false });
    if (card.email) items.push({ kind: 'email', label: card.email, href: `mailto:${card.email.trim()}`, external: false });
    if (card.website) items.push({ kind: 'website', label: card.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), href: withProtocol(card.website), external: true });
    if (card.location) items.push({ kind: 'location', label: card.location, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.location)}`, external: true });
    if (card.instagram) items.push({ kind: 'instagram', label: `@${instagramHandle(card.instagram)}`, href: `https://instagram.com/${encodeURIComponent(instagramHandle(card.instagram))}`, external: true });
    return items;
}
