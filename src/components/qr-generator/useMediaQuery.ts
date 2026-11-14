'use client';

import { useSyncExternalStore } from 'react';

/** Reads a CSS media query without effects (SSR-safe: false on the server). */
export default function useMediaQuery(query: string): boolean {
    return useSyncExternalStore(
        (notify) => {
            const m = window.matchMedia(query);
            m.addEventListener('change', notify);
            return () => m.removeEventListener('change', notify);
        },
        () => window.matchMedia(query).matches,
        () => false,
    );
}
