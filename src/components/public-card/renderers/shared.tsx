import type { CSSProperties, ReactNode } from 'react';
import { ImageIcon } from 'lucide-react';
import type { PublicCardProfile } from '@/lib/publicCard';
import type { CardLink, StatRow } from '@/types/card-design.types';
import { contactItems } from '../contactItems';
import LinkIcon from '../LinkIcon';
import { instagramHandle } from '@/lib/vcard';

/** Name and role as shown on the card. In the editor an empty field shows a hint; on the public page it is just left out. */
export const shownText = (value: string | undefined, preview: boolean | undefined, hint: string) => (value?.trim() ? value.trim() : preview ? hint : '');

/** The links to draw. In the editor an empty list shows three placeholders so the layout can be judged. */
export const linksToShow = (links: CardLink[], preview: boolean | undefined, count = 3): (CardLink & { placeholder?: boolean })[] =>
    links.length || !preview
        ? links
        : Array.from({ length: count }, (_, i) => ({ id: `ph${i}`, label: 'Your link', icon: 'link' as const, kind: 'external' as const, url: '#', visible: true, placeholder: true }));

export const statsToShow = (value: unknown, preview: boolean | undefined): StatRow[] => {
    const rows = Array.isArray(value) ? (value as StatRow[]) : [];
    return rows.length || !preview ? rows : [{ value: '0', label: 'Label' }, { value: '0', label: 'Label' }, { value: '0', label: 'Label' }];
};

/** A link as a row. `children` is drawn inside, so each template styles its own link. */
export function LinkAnchor({ link, className, style, children }: { link: CardLink; className?: string; style?: CSSProperties; children: ReactNode }) {
    // A link to one of the card's own pages (the showcase) opens in the same tab; everything else in a new one.
    const internal = link.url.startsWith('/');
    return (
        <a href={link.url} {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className={className} style={style}>
            {children}
        </a>
    );
}

/** A photo, or a quiet placeholder in the editor, or nothing on the public page. */
export function Photo({ src, alt, className, style, preview, round }: { src?: string | null; alt: string; className?: string; style?: CSSProperties; preview?: boolean; round?: boolean }) {
    if (src) {
        // eslint-disable-next-line @next/next/no-img-element -- remote customer photo already resized by the CDN
        return <img src={src} alt={alt} className={`object-cover ${className ?? ''}`} style={style} />;
    }
    if (!preview) return null;
    return (
        <div className={`flex items-center justify-center bg-black/[0.07] text-black/30 ${round ? 'rounded-full' : ''} ${className ?? ''}`} style={style} aria-hidden>
            <ImageIcon size={28} />
        </div>
    );
}

/** The card's own contact methods as small icons (phone, WhatsApp, Instagram, mail...). */
export function contactIcons(card: PublicCardProfile) {
    return contactItems(card).filter((i) => i.kind === 'phone' || i.kind === 'email' || i.kind === 'instagram').map((i) => ({
        key: i.kind,
        href: i.href,
        icon: <LinkIcon name={i.kind === 'email' ? 'mail' : i.kind === 'phone' ? 'phone' : 'instagram'} size={20} />,
        label: i.kind === 'instagram' ? `@${instagramHandle(card.instagram ?? '')}` : i.label,
    }));
}
