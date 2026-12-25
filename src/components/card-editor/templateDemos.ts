import type { PublicCardProfile } from '@/lib/publicCard';
import type { CardDesignData } from '@/types/card-design.types';

/**
 * How a template looks when it is shown "as designed" in the template list: the template's own colours and a sample
 * person with sample photos (files in /public/card-demo). A template without a demo yet is drawn with the customer's
 * own details and empty photo spots. The customer's own colours and photos are shown in the live preview instead.
 */
interface Demo { thumb?: string; card: Omit<PublicCardProfile, 'owner_id' | 'qr_token'>; settings: CardDesignData }

const link = (id: string, label: string, image: string) => ({ id, label, icon: 'link' as const, kind: 'external' as const, url: 'https://example.com', visible: true, image });

const DEMOS: Record<string, Demo> = {
    olive: {
        thumb: '/card-demo/olive/thumb.jpg',
        card: { name: 'Ananya Rao', role: 'Interior Designer', mobile_number: '9876543210', email: 'hello@example.com', instagram: '@ananya.rao' },
        settings: {
            theme: {},
            images: { portrait: '/card-demo/olive/portrait.jpg' },
            options: { initials: 'ar' },
            links: [
                link('demo1', 'View projects', '/card-demo/olive/tile-1.jpg'),
                link('demo2', 'Book a consultation', '/card-demo/olive/tile-2.jpg'),
                link('demo3', 'Find my studio', '/card-demo/olive/tile-3.jpg'),
            ],
        },
    },
};

DEMOS.paper = {
    thumb: '/card-demo/paper/thumb.jpg',
    card: { name: 'Riya Paul', role: 'Illustrator', mobile_number: '9876543210', email: 'hello@example.com', instagram: '@riya.paul' },
    settings: {
        theme: {},
        images: { portrait: '/card-demo/paper/portrait.jpg', artwork_1: '/card-demo/paper/art-1.jpg', artwork_2: '/card-demo/paper/art-2.jpg', artwork_3: '/card-demo/paper/art-3.jpg' },
        options: {},
        links: [
            { id: 'demop1', label: 'View portfolio', icon: 'link', kind: 'external', url: 'https://example.com', visible: true },
            { id: 'demop2', label: 'Commission a piece', icon: 'link', kind: 'external', url: 'https://example.com', visible: true },
        ],
    },
};

const EMPTY: CardDesignData = { theme: {}, images: {}, options: {}, links: [] };

/** A ready-made picture of the design to show in the list, when there is one. */
export const thumbFor = (key: string): string | undefined => DEMOS[key]?.thumb;

export const demoFor = (key: string, own: PublicCardProfile): { card: PublicCardProfile; settings: CardDesignData } => {
    const demo = DEMOS[key];
    return demo ? { card: { ...own, photo_url: null, location: '', website: '', ...demo.card }, settings: demo.settings } : { card: own, settings: EMPTY };
};
