import type { PublicCardProfile } from '@/lib/publicCard';

/** Keeps a value on one line and escapes the characters vCard treats specially, so card text cannot inject extra fields. */
const clean = (value: string) => value.replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').trim();

export const withProtocol = (url: string) => (/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
export const instagramHandle = (handle: string) => handle.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, '').replace(/^@/, '');

export function buildVCard(card: PublicCardProfile): string {
    const fullName = card.name?.trim() || 'Contact';
    const [first = '', ...rest] = fullName.split(' ');
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${clean(fullName)}`, `N:${clean(rest.join(' '))};${clean(first)};;;`];
    if (card.role) lines.push(`TITLE:${clean(card.role)}`);
    if (card.mobile_number) lines.push(`TEL;TYPE=CELL,VOICE:${clean(card.mobile_number)}`);
    if (card.email) lines.push(`EMAIL;TYPE=INTERNET,WORK:${clean(card.email)}`);
    if (card.website) lines.push(`URL:${withProtocol(card.website).replace(/[\r\n]+/g, '')}`);
    if (card.location) lines.push(`ADR;TYPE=WORK:;;${clean(card.location)};;;;`);
    if (card.instagram) lines.push(`X-SOCIALPROFILE;type=instagram:https://instagram.com/${encodeURIComponent(instagramHandle(card.instagram))}`);
    lines.push('NOTE:Mochingo Digital Profile', 'END:VCARD');
    return lines.join('\r\n') + '\r\n';
}

export function downloadVCard(card: PublicCardProfile) {
    const blob = new Blob([buildVCard(card)], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(card.name?.trim() || 'Contact').replace(/[^a-zA-Z0-9_-]/g, '_')}.vcf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
