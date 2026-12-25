'use client';

import { useCallback, useEffect, useState } from 'react';
import { cardApiError, cardShowcaseApi, type ShowcaseItemInput } from '@/lib/cardStudioApi';
import type { OwnerShowcase, OwnerShowcaseItem } from '@/types/card-showcase.types';

/**
 * The showcase items of one card and template, as the owner manages them. Every change is saved straight away
 * (the server is the only source of truth), so what the editor shows is what is stored.
 */
export function useShowcase(token: string, templateKey: string | undefined, enabled: boolean) {
    const [data, setData] = useState<OwnerShowcase | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!enabled || !templateKey) return;
        let stale = false;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- flag the start of a fetch for the template shown
        setLoading(true);
        cardShowcaseApi.list(token, templateKey)
            .then((d) => { if (!stale) { setData(d); setError(null); } })
            .catch((e) => { if (!stale) setError(cardApiError(e, 'We could not load your items.')); })
            .finally(() => { if (!stale) setLoading(false); });
        return () => { stale = true; };
    }, [token, templateKey, enabled]);

    const patch = (fn: (items: OwnerShowcaseItem[]) => OwnerShowcaseItem[]) => setData((d) => (d ? { ...d, items: fn(d.items) } : d));

    const create = useCallback(async (input: ShowcaseItemInput) => {
        const item = await cardShowcaseApi.create(token, templateKey!, input);
        setData((d) => (d ? { ...d, items: [...d.items, item] } : d));
        return item;
    }, [token, templateKey]);

    const update = useCallback(async (id: string, input: ShowcaseItemInput) => {
        const item = await cardShowcaseApi.update(token, id, input);
        try {
            // Featuring moves an item to the top, so take the server's order.
            setData(await cardShowcaseApi.list(token, templateKey!));
        } catch {
            patch((items) => items.map((i) => (i.id === id ? item : i)));
        }
        return item;
    }, [token, templateKey]);

    const remove = useCallback(async (id: string) => {
        await cardShowcaseApi.remove(token, id);
        patch((items) => items.filter((i) => i.id !== id));
    }, [token]);

    const reorder = useCallback(async (ids: string[]) => {
        setData(await cardShowcaseApi.reorder(token, templateKey!, ids));
    }, [token, templateKey]);

    return { data, loading, error, create, update, remove, reorder, items: data?.items ?? [] };
}
export type ShowcaseState = ReturnType<typeof useShowcase>;
