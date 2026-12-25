/**
 * Server-side loading and SEO helpers for public digital cards (`/card/[token]`).
 * The backend decides what may be shown (expiry, revocation, unreleased templates); this file only asks and renders.
 */
import { cache } from 'react';
import { isAxiosError } from 'axios';
import type { Metadata } from 'next';
import api from '@/lib/api';
import type { CardDesignData } from '@/types/card-design.types';
import type { UnavailableCard } from '@/types/card-studio.types';

export interface PublicCardProfile {
    owner_id: string;
    qr_token: string;
    photo_url?: string | null;
    name?: string;
    role?: string;
    mobile_number?: string;
    email?: string;
    website?: string;
    instagram?: string;
    location?: string;
}

export interface AvailableCard {
    available: true;
    profile: PublicCardProfile;
    template_key: string;
    design: CardDesignData;
    is_expired: boolean;
    is_blocked: boolean;
    expires_at: string;
    days_left: number;
    support_phone: string;
}

export type PublicCardResult = AvailableCard | UnavailableCard;

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.mochingo.com').replace(/\/+$/, '');

/** The one address of a card, in lower case, whatever way the visitor arrived (NFC, QR or typed). */
export const publicCardUrl = (token: string) => `${APP_URL}/card/${encodeURIComponent(token.toLowerCase())}`;

/**
 * One request per page render (React `cache` shares it between generateMetadata and the page). Never cached
 * across requests: the data must reflect expiry and revocation the moment they happen. Null means "no such card".
 */
export const loadPublicCard = cache(async (token: string): Promise<PublicCardResult | null> => {
    try {
        const res = await api.get(`/card/public/${encodeURIComponent(token)}`, { headers: { 'Cache-Control': 'no-cache' } });
        return res.data?.data as PublicCardResult;
    } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
    }
});

const NO_INDEX: Metadata['robots'] = { index: false, follow: false };

/** Can search engines show this card? Only a live, active, unexpired profile. */
export const isIndexable = (r: PublicCardResult | null): r is AvailableCard => Boolean(r && r.available && !r.is_blocked && !r.is_expired);

export const buildCardMetadata = (token: string, result: PublicCardResult | null): Metadata => {
    const url = publicCardUrl(token);
    if (!result) return { title: 'Profile not found', robots: NO_INDEX };
    // Unavailable, blocked and expired cards expose nothing about the person, not even in the page title.
    if (!isIndexable(result)) return { title: 'Profile unavailable', robots: NO_INDEX, alternates: { canonical: url } };

    const { name, role, photo_url } = result.profile;
    const who = name?.trim() || 'Digital profile';
    const title = role?.trim() ? `${who} · ${role.trim()}` : who;
    const description = `${who}${role?.trim() ? `, ${role.trim()}` : ''}. Save the contact, call, email or visit the website from this digital card.`;
    return {
        title,
        description,
        alternates: { canonical: url },
        robots: { index: true, follow: true },
        openGraph: {
            title,
            description,
            url,
            siteName: 'Mochingo',
            type: 'profile',
            ...(photo_url ? { images: [{ url: photo_url, alt: who }] } : {}),
        },
        twitter: { card: photo_url ? 'summary_large_image' : 'summary', title, description, ...(photo_url ? { images: [photo_url] } : {}) },
    };
};
