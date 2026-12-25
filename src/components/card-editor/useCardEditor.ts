'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import { cardApiCode, cardApiError, cardStudioApi, type DesignSave, type OwnerDesign } from '@/lib/cardStudioApi';
import { checkLink } from '@/lib/cardLinks';
import { contrastRatio, isHex, MIN_TEXT_CONTRAST } from '@/lib/colour';
import { emptyDesign, type CardDesignData, type ProfileData, type TemplateSettings } from '@/types/card-design.types';
import type { Catalog, CatalogTemplate } from '@/types/card-studio.types';
import { templateState } from '../card-studio/templateStatus';

export type Snapshot = { profile: ProfileData; selected: string; settings: Record<string, CardDesignData> };

const normalise = (s?: TemplateSettings): CardDesignData => ({ ...emptyDesign(), ...(s ?? {}) } as CardDesignData);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** What changed in one template's settings, in the shape the server expects (null removes a value). */
export const diffSettings = (before: CardDesignData, now: CardDesignData): DesignSave => {
    const out: DesignSave = {};
    const map = (a: Record<string, unknown>, b: Record<string, unknown>) => {
        const d: Record<string, unknown> = {};
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[k], b[k])) d[k] = b[k] === undefined ? null : b[k];
        return Object.keys(d).length ? d : undefined;
    };
    const theme = map(before.theme, now.theme);
    const images = map(before.images, now.images);
    const options = map(before.options, now.options);
    if (theme) out.theme = theme as Record<string, string | null>;
    if (images) out.images = images as Record<string, string | null>;
    if (options) out.options = options;
    if (!same(before.links, now.links)) out.links = now.links;
    return out;
};

export type SaveOutcome = { ok: true; message: string } | { ok: false; message: string; code?: string };

/** All the state of the card editor: what is saved, what the customer has changed, and how to save it. */
export function useCardEditor(token: string) {
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [catalog, setCatalog] = useState<Catalog | null>(null);
    const [server, setServer] = useState<OwnerDesign | null>(null);
    const [original, setOriginal] = useState<Snapshot | null>(null);
    const [draft, setDraft] = useState<Snapshot | null>(null);
    const [saving, setSaving] = useState(false);

    const apply = useCallback((design: OwnerDesign, cat: Catalog) => {
        const settings: Record<string, CardDesignData> = {};
        for (const t of cat.templates) settings[t.key] = normalise(design.template_settings?.[t.key]);
        const snap: Snapshot = {
            profile: design.profile ?? { name: '', role: '', mobile_number: '', email: '', website: '', instagram: '', location: '', photo_url: null },
            selected: design.draft_template_key || design.template_key,
            settings,
        };
        setServer(design);
        setCatalog(cat);
        setOriginal(snap);
        setDraft(structuredClone(snap));
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const [design, cat] = await Promise.all([cardStudioApi.getDesign(token), cardStudioApi.catalog()]);
            apply(design, cat);
        } catch (err) {
            setLoadError(cardApiError(err, 'We could not open this card. Please try again.'));
        } finally {
            setLoading(false);
        }
    }, [token, apply]);

    useEffect(() => {
        let stale = false;
        Promise.all([cardStudioApi.getDesign(token), cardStudioApi.catalog()])
            .then(([design, cat]) => { if (!stale) apply(design, cat); })
            .catch((err) => { if (!stale) setLoadError(cardApiError(err, 'We could not open this card. Please try again.')); })
            .finally(() => { if (!stale) setLoading(false); });
        return () => { stale = true; };
    }, [token, apply]);

    /** After a purchase: refresh what is unlocked without touching what the customer has typed. */
    const refreshCatalog = useCallback(async () => {
        setCatalog(await cardStudioApi.catalog());
    }, []);

    const templates = useMemo(() => catalog?.templates ?? [], [catalog]);
    const byKey = useMemo(() => new Map(templates.map((t) => [t.key as string, t])), [templates]);
    const selectedTemplate: CatalogTemplate | undefined = draft ? byKey.get(draft.selected) : undefined;
    const usable = (t?: CatalogTemplate) => {
        if (!t) return false;
        const st = templateState(t);
        return st === 'free' || st === 'unlocked';
    };
    const canEdit = usable(selectedTemplate);

    const update = useCallback((fn: (d: Snapshot) => void) => {
        setDraft((d) => {
            if (!d) return d;
            const next = structuredClone(d);
            fn(next);
            return next;
        });
    }, []);

    const profileDirty = Boolean(original && draft && !same(original.profile, draft.profile));
    const dirtyTemplates = useMemo(() => {
        if (!original || !draft) return [] as string[];
        return Object.keys(draft.settings).filter((k) => !same(original.settings[k], draft.settings[k]) && usable(byKey.get(k)));
    }, [original, draft, byKey]);
    const selectionDirty = Boolean(original && draft && original.selected !== draft.selected && usable(selectedTemplate));
    const dirty = profileDirty || dirtyTemplates.length > 0 || selectionDirty;

    /** Problems that stop saving, with the reason shown to the customer. */
    const problems = useMemo(() => {
        const list: string[] = [];
        if (!draft) return list;
        if (draft.profile.name.length > 120) list.push('The name is too long.');
        for (const key of dirtyTemplates.length ? dirtyTemplates : [draft.selected]) {
            const t = byKey.get(key);
            const s = draft.settings[key];
            if (!t || !s) continue;
            for (const [k, v] of Object.entries(s.theme)) if (v && !isHex(v)) list.push(`${t.name}: ${k} colour must look like #5B2FD0.`);
            const theme = { ...t.default_theme, ...s.theme };
            if (theme.text && theme.background && isHex(theme.text) && isHex(theme.background) && contrastRatio(theme.text, theme.background) < MIN_TEXT_CONTRAST) {
                list.push(`${t.name}: the text colour is too close to the background colour.`);
            }
            for (const link of s.links) {
                const msg = checkLink(link);
                if (msg) list.push(`${t.name}: ${link.label || 'a link'} — ${msg}`);
            }
        }
        return list;
    }, [draft, dirtyTemplates, byKey]);

    /** Saving would change what visitors see (another released template becomes the live one). The customer must confirm. */
    const needsPublishConfirm = Boolean(selectionDirty && selectedTemplate?.renderer_ready && server && draft && draft.selected !== server.template_key);

    const save = useCallback(async (confirmPublish = false): Promise<SaveOutcome> => {
        if (!original || !draft || !server) return { ok: false, message: 'Nothing to save.' };
        setSaving(true);
        try {
            let message = 'Your changes are saved.';
            // 1. The design (template choice and every template the customer changed): one request, all or nothing.
            const body: DesignSave & { configs?: Record<string, DesignSave> } = {};
            // Publishing a saved draft: the selection did not change in this session, but the customer has now confirmed it.
            const publishing = confirmPublish && Boolean(selectedTemplate?.renderer_ready) && usable(selectedTemplate) && draft.selected !== server.template_key;
            if (selectionDirty || publishing) {
                body.template_key = draft.selected;
                if (confirmPublish || draft.selected === server.template_key) body.confirm_publish = true;
            }
            const configs: Record<string, DesignSave> = {};
            for (const key of dirtyTemplates) configs[key] = diffSettings(original.settings[key], draft.settings[key]);
            if (Object.keys(configs).length) body.configs = configs;
            if (body.template_key || body.configs) {
                const saved = await cardStudioApi.saveDesign(token, body);
                const chosen = byKey.get(saved.draft_template_key || saved.template_key);
                if (confirmPublish && saved.template_key === draft.selected) message = `Published. Visitors now see ${chosen?.name ?? 'your new design'} on your card.`;
                else if (saved.draft_template_key && saved.draft_template_key !== saved.template_key) {
                    const live = byKey.get(saved.template_key)?.name ?? 'your current design';
                    message = `Saved. ${chosen?.name ?? 'This template'} is not released yet, so your public card still shows ${live}.`;
                }
            }
            // 2. The card's details and photo.
            if (profileDirty) {
                const p = draft.profile;
                const form = new FormData();
                form.append('token', token);
                for (const k of ['name', 'role', 'mobile_number', 'email', 'website', 'instagram', 'location'] as const) if (p[k].trim()) form.append(k, p[k].trim());
                form.append('photo_url', p.photo_url ?? '');
                try {
                    await api.post('/card/setup', form, { headers: { Authorization: `Bearer ${useConsumerAuthStore.getState().token}` } });
                } catch (err) {
                    await load();
                    return { ok: false, message: `Your design was saved, but your details were not: ${cardApiError(err)}` };
                }
            }
            await load();
            return { ok: true, message };
        } catch (err) {
            return { ok: false, message: cardApiError(err), code: cardApiCode(err) };
        } finally {
            setSaving(false);
        }
    }, [original, draft, server, selectionDirty, dirtyTemplates, profileDirty, token, byKey, load, selectedTemplate]);

    /** Forgets a template's photos in both the saved copy and the draft (after they were deleted on the server), keeping every other unsaved change. */
    const forgetPhotos = useCallback((key: string) => {
        const strip = (snap: Snapshot | null) => {
            if (!snap?.settings[key]) return snap;
            const next = structuredClone(snap);
            next.settings[key].images = {};
            next.settings[key].links = next.settings[key].links.map((l) => { const c = { ...l }; delete c.image; return c; });
            return next;
        };
        setOriginal(strip);
        setDraft(strip);
    }, []);

    const reset = useCallback(() => original && setDraft(structuredClone(original)), [original]);

    return {
        loading, loadError, reload: load, refreshCatalog, catalog, server, original, draft, update, templates, byKey, selectedTemplate, usable, canEdit,
        dirty, profileDirty, dirtyTemplates, selectionDirty, needsPublishConfirm, problems, saving, save, reset, forgetPhotos,
        selectedSettings: draft && selectedTemplate ? draft.settings[selectedTemplate.key] ?? emptyDesign() : emptyDesign(),
    };
}
export type CardEditorState = ReturnType<typeof useCardEditor>;
