import type { CatalogTemplate } from '@/types/card-studio.types';
import type { CardDesignData } from '@/types/card-design.types';

/** Every photo a template's settings hold: its photo spots and the pictures on its buttons. */
export const photosOf = (s: CardDesignData | undefined): string[] => [
    ...Object.values(s?.images ?? {}),
    ...(s?.links ?? []).map((l) => l.image).filter((u): u is string => Boolean(u)),
];

/**
 * Which of the old template's photos could fill the new template's empty photo spots: a spot with the same name
 * first, then a spot of the same shape. Each photo is used once. Nothing is invented: no match means the spot stays empty.
 */
export function reusablePhotos(from: CardDesignData | undefined, fromTemplate: CatalogTemplate | undefined, to: CatalogTemplate, toSettings: CardDesignData | undefined): Record<string, string> {
    const pool = Object.entries(from?.images ?? {}).filter(([, url]) => Boolean(url));
    const aspectOf = (key: string) => fromTemplate?.image_slots.find((s) => s.key === key)?.aspect;
    const out: Record<string, string> = {};
    const used = new Set<string>();
    const free = to.image_slots.filter((s) => !toSettings?.images?.[s.key]);
    for (const slot of free) {
        const hit = pool.find(([key, url]) => key === slot.key && !used.has(url));
        if (hit) { out[slot.key] = hit[1]; used.add(hit[1]); }
    }
    for (const slot of free) {
        if (out[slot.key]) continue;
        const hit = pool.find(([key, url]) => !used.has(url) && aspectOf(key) === slot.aspect);
        if (hit) { out[slot.key] = hit[1]; used.add(hit[1]); }
    }
    return out;
}
