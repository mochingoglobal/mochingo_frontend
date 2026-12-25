/** Server-side loading and SEO helpers for a card's showcase pages (`/card/[token]/showcase`). */
import { cache } from 'react';
import { isAxiosError } from 'axios';
import type { Metadata } from 'next';
import api from '@/lib/api';
import { publicCardUrl } from '@/lib/publicCard';
import type { PublicShowcaseDetail, PublicShowcaseList } from '@/types/card-showcase.types';

const get = async <T>(path: string): Promise<T | null> => {
    try {
        const res = await api.get(path, { headers: { 'Cache-Control': 'no-cache' } });
        return res.data?.data as T;
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
    }
};

/** One request per render (shared by generateMetadata and the page). Never cached across requests: expiry and hiding apply at once. */
const q = (link?: string) => (link ? `?link=${encodeURIComponent(link)}` : '');
export const loadShowcase = cache((token: string, link?: string) => get<PublicShowcaseList>(`/card/public/${encodeURIComponent(token)}/showcase${q(link)}`));
export const loadShowcaseItem = cache((token: string, id: string, link?: string) => get<PublicShowcaseDetail>(`/card/public/${encodeURIComponent(token)}/showcase/${encodeURIComponent(id)}${q(link)}`));

const NO_INDEX: Metadata['robots'] = { index: false, follow: false };
const clip = (text: string, n = 160) => (text.length > n ? `${text.slice(0, n - 1).trimEnd()}…` : text);

export const showcaseUrl = (token: string, itemId?: string, link?: string) => `${publicCardUrl(token)}/showcase${itemId ? `/${itemId}` : ''}${q(link)}`;

export const buildShowcaseMetadata = (token: string, data: PublicShowcaseList | null): Metadata => {
    if (!data) return { title: 'Page not found', robots: NO_INDEX };
    const who = data.card.name || 'Digital profile';
    const title = `${data.showcase.title} · ${who}`;
    const description = clip(`${data.showcase.title} by ${who}${data.card.location ? `, ${data.card.location}` : ''}. ${data.items.length} ${data.items.length === 1 ? 'item' : 'items'}.`);
    const image = data.items.find((i) => i.images[0])?.images[0];
    const url = showcaseUrl(token);
    return {
        title, description, alternates: { canonical: url }, robots: { index: true, follow: true },
        openGraph: { title, description, url, siteName: 'Mochingo', type: 'website', ...(image ? { images: [{ url: image, alt: title }] } : {}) },
        twitter: { card: image ? 'summary_large_image' : 'summary', title, description, ...(image ? { images: [image] } : {}) },
    };
};

export const buildShowcaseItemMetadata = (token: string, data: PublicShowcaseDetail | null): Metadata => {
    if (!data) return { title: 'Page not found', robots: NO_INDEX };
    const { item } = data;
    const who = data.card.name || 'Digital profile';
    const title = `${item.title} · ${data.showcase.title} · ${who}`;
    const description = clip(item.description || `${item.title}${item.category ? ` (${item.category})` : ''}${item.price ? `, ${item.price}` : ''} from ${who}.`);
    const url = showcaseUrl(token, item.id);
    const image = item.images[0];
    return {
        title, description, alternates: { canonical: url }, robots: { index: true, follow: true },
        openGraph: { title, description, url, siteName: 'Mochingo', type: 'website', ...(image ? { images: [{ url: image, alt: item.title }] } : {}) },
        twitter: { card: image ? 'summary_large_image' : 'summary', title, description, ...(image ? { images: [image] } : {}) },
    };
};
