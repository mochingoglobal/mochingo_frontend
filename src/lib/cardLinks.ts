import type { CardLink, LinkIconName } from '@/types/card-design.types';

/** The same address rules as the server (mochingo_backend card-design.service.ts), so mistakes show up while typing. */
export const checkLinkUrl = (raw: string): string | null => {
    let value = raw.trim();
    if (!value) return 'Enter where this link should go.';
    if (value.length > 500) return 'This address is too long.';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = `https://${value}`;
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        return 'This address does not look right.';
    }
    if (!['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol)) return 'Use an address that starts with https://, tel: or mailto:.';
    if (url.protocol.startsWith('http')) {
        const labels = url.hostname.split('.');
        const devHost = process.env.NODE_ENV !== 'production' && url.hostname === 'localhost';
        if (!devHost && (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(url.hostname) || /^\d+$/.test(labels[labels.length - 1]))) return 'This address does not look right. Use a full web address such as https://example.com.';
    } else if (value.length < 8) {
        return 'This address does not look right.';
    }
    return null;
};

export const checkLink = (link: CardLink): string | null => {
    if (!link.label.trim()) return 'Give the link a label.';
    if (link.label.trim().length > 40) return 'The label can be at most 40 characters.';
    if (link.kind === 'external') return checkLinkUrl(link.url);
    return null;
};

export const newLinkId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const blankLink = (icon: LinkIconName = 'link'): CardLink => ({ id: newLinkId(), label: '', icon, kind: 'external', url: '', visible: true });
