'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Pin } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BannerItem, BannerLinkType, CategoryItem, MediaView, ProductItem, StoreView } from '@/types/store.types';
import { formatDate, friendlyError, toDateInput, type StoreClient } from '@/lib/storeApi';
import { Btn, Card, ConfirmButton, Empty, Field, Notice, Sheet, Spinner, SwitchRow, UsageBar, focusRing, inputCls } from '@/components/store/kit';
import ImageUploader from './ImageUploader';
import { DateField, Select } from '@/components/store/inputs';

interface Props {
    client: StoreClient;
    store: StoreView;
    categories: CategoryItem[];
    canEdit: boolean;
    flash: (text: string, tone?: 'ok' | 'bad') => void;
    onChanged: () => void;
}

interface Draft {
    id?: string;
    images: MediaView[];
    link_type: BannerLinkType;
    link_target: string;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    is_popup: boolean;
    popup_starts_at: string;
    popup_ends_at: string;
    popup_seconds: string;
}

const blank: Draft = { images: [], link_type: 'none', link_target: '', starts_at: '', ends_at: '', is_active: true, is_popup: false, popup_starts_at: '', popup_ends_at: '', popup_seconds: '6' };

const LINK_LABEL: Record<BannerLinkType, string> = {
    none: 'Nothing, just a poster',
    product: 'A product',
    category: 'A category',
    url: 'A website link',
    whatsapp: 'WhatsApp message',
};

export default function BannersTab({ client, store, categories, canEdit, flash, onChanged }: Props) {
    const [items, setItems] = useState<BannerItem[]>([]);
    const [products, setProducts] = useState<ProductItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems((await client.list<BannerItem>('banners')).items);
        } catch (err) {
            flash(friendlyError(err, 'Could not load banners.'), 'bad');
        } finally {
            setLoading(false);
        }
    }, [client, flash]);

    useEffect(() => {
        if (store.features.banners) load();
        else setLoading(false);
    }, [load, store.features.banners]);

    useEffect(() => {
        if (draft?.link_type === 'product' && products.length === 0) {
            client.list<ProductItem>('products', { limit: 60 }).then((r) => setProducts(r.items)).catch(() => undefined);
        }
    }, [draft?.link_type, client, products.length]);

    if (!store.features.banners) {
        return (
            <div className="space-y-4">
                <h2 className="text-xl font-bold text-mochingo-warm-oat">Banners</h2>
                <Empty title="Banners are not on your plan" body="Offer posters at the top of your store are an add-on. Ask Mochingo to switch them on." />
            </div>
        );
    }

    const used = store.usage?.max_banners ?? items.length;
    const popupOk = store.features.popup_banner;

    const openEdit = (b: BannerItem) =>
        setDraft({
            id: b.id,
            images: b.image ? [b.image] : [],
            link_type: b.link_type,
            link_target: b.link_target,
            starts_at: toDateInput(b.starts_at),
            ends_at: toDateInput(b.ends_at),
            is_active: b.is_active,
            is_popup: b.is_popup,
            popup_starts_at: toDateInput(b.popup_starts_at),
            popup_ends_at: toDateInput(b.popup_ends_at),
            popup_seconds: String(b.popup_seconds),
        });

    const save = async () => {
        if (!draft) return;
        setSaving(true);
        try {
            // End dates are inclusive of the whole day.
            const endOfDay = (d: string) => (d ? `${d}T23:59:59` : null);
            const startOfDay = (d: string) => (d ? `${d}T00:00:00` : null);
            const body: Record<string, unknown> = {
                image_media_id: draft.images[0]?.id,
                link_type: draft.link_type,
                link_target: draft.link_target,
                starts_at: startOfDay(draft.starts_at),
                ends_at: endOfDay(draft.ends_at),
                is_active: draft.is_active,
                is_popup: draft.is_popup,
                popup_starts_at: startOfDay(draft.popup_starts_at),
                popup_ends_at: endOfDay(draft.popup_ends_at),
                popup_seconds: Number(draft.popup_seconds) || 0,
            };
            if (draft.id) await client.update('banners', draft.id, body);
            else await client.create('banners', body);
            setDraft(null);
            flash(draft.id ? 'Banner saved' : 'Banner added');
            await load();
            onChanged();
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!draft?.id) return;
        setSaving(true);
        try {
            await client.remove('banners', draft.id);
            setDraft(null);
            flash('Banner deleted');
            await load();
            onChanged();
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-mochingo-warm-oat">Banners</h2>
                    <p className="text-[13px] text-mochingo-warm-oat/55">Posters shown at the top of your store.</p>
                </div>
                <Btn onClick={() => setDraft({ ...blank })} disabled={!canEdit || (used >= store.limits.max_banners && client.scope.kind === 'owner')}>
                    <Plus className="h-4 w-4" aria-hidden /> Add banner
                </Btn>
            </div>
            <Card>
                <UsageBar label="Banners used" used={used} limit={store.limits.max_banners} />
            </Card>

            {loading ? (
                <Spinner />
            ) : items.length === 0 ? (
                <Empty title="No banners yet" body="Add a poster for an offer or sale. Customers see it first when they scan your QR." />
            ) : (
                <ul className="space-y-3">
                    {items.map((b) => (
                        <li key={b.id}>
                            <button onClick={() => canEdit && openEdit(b)} className={cn('block w-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] text-left', focusRing)} aria-label="Edit banner">
                                {b.image && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={b.image.medium} alt="Banner poster" className={cn('aspect-[16/7] w-full object-cover', !b.is_active && 'opacity-40')} />
                                )}
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-xs text-mochingo-warm-oat/60">
                                    {b.is_popup && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-mochingo-warm-oat px-2.5 py-1 font-bold text-mochingo-rich-black">
                                            <Pin className="h-3 w-3" aria-hidden /> Popup
                                        </span>
                                    )}
                                    {!b.is_active && <span className="font-semibold text-amber-200">Hidden</span>}
                                    <span>{LINK_LABEL[b.link_type]}</span>
                                    {(b.starts_at || b.ends_at) && (
                                        <span>
                                            {formatDate(b.starts_at)} to {formatDate(b.ends_at)}
                                        </span>
                                    )}
                                    {b.edited_by === 'admin' && <span>Edited by Mochingo</span>}
                                </div>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <Sheet
                open={Boolean(draft)}
                onClose={() => !saving && setDraft(null)}
                title={draft?.id ? 'Edit banner' : 'Add banner'}
                footer={
                    draft && (
                        <div className="flex items-center justify-between gap-3">
                            {draft.id ? <ConfirmButton label="Delete" confirmLabel="Tap again to delete" onConfirm={remove} busy={saving} /> : <span />}
                            <Btn onClick={save} busy={saving} disabled={draft.images.length === 0}>
                                {draft.id ? 'Save changes' : 'Add banner'}
                            </Btn>
                        </div>
                    )
                }
            >
                {draft && (
                    <div className="space-y-5">
                        <Field label="Poster image" hint="A wide image works best, around 1600 × 700.">
                            <ImageUploader client={client} purpose="banner" images={draft.images} max={1} label="Add poster" onChange={(images) => setDraft({ ...draft, images })} onError={(m) => flash(m, 'bad')} />
                        </Field>

                        <Field label="When customers tap it, open">
<Select value={draft.link_type} onChange={(v) => setDraft({ ...draft, link_type: v as BannerLinkType, link_target: '' })} options={(Object.keys(LINK_LABEL) as BannerLinkType[]).map((k) => ({ value: k, label: LINK_LABEL[k], disabled: k === 'whatsapp' && !store.features.whatsapp_enquiry }))} />
                        </Field>
                        {draft.link_type === 'product' && (
                            <Field label="Product">
<Select value={draft.link_target} onChange={(v) => setDraft({ ...draft, link_target: v })} placeholder="Choose a product" options={products.map((p) => ({ value: p.id, label: p.name }))} />
                            </Field>
                        )}
                        {draft.link_type === 'category' && (
                            <Field label="Category">
<Select value={draft.link_target} onChange={(v) => setDraft({ ...draft, link_target: v })} placeholder="Choose a category" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
                            </Field>
                        )}
                        {draft.link_type === 'url' && (
                            <Field label="Website link" hint="Must start with https://">
                                <input className={inputCls} inputMode="url" value={draft.link_target} onChange={(e) => setDraft({ ...draft, link_target: e.target.value })} placeholder="https://" />
                            </Field>
                        )}
                        {draft.link_type === 'whatsapp' && (
                            <Field label="Message customers send you" hint="Opens WhatsApp to your enquiry number.">
                                <input className={inputCls} value={draft.link_target} maxLength={300} onChange={(e) => setDraft({ ...draft, link_target: e.target.value })} placeholder="Hi, I saw your Diwali offer" />
                            </Field>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Show from" hint="Optional">
                                <DateField value={draft.starts_at} onChange={(v) => setDraft({ ...draft, starts_at: v })} />
                            </Field>
                            <Field label="Show until" hint="Optional">
                                <DateField value={draft.ends_at} onChange={(v) => setDraft({ ...draft, ends_at: v })} min={draft.starts_at || undefined} />
                            </Field>
                        </div>

                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            <SwitchRow title="Show in store" checked={draft.is_active} onChange={(v) => setDraft({ ...draft, is_active: v })} />
                            <SwitchRow
                                title="Pin as popup"
                                description={popupOk ? 'Customers see this poster first, over the page. Only one banner can be the popup.' : 'Popup banner is not on your plan. Ask Mochingo to add it.'}
                                checked={draft.is_popup}
                                disabled={!popupOk && !draft.is_popup}
                                onChange={(v) => setDraft({ ...draft, is_popup: v })}
                            />
                        </div>

                        {draft.is_popup && (
                            <div className="space-y-4 rounded-2xl border border-white/10 p-4">
                                <p className="text-[13px] leading-relaxed text-mochingo-warm-oat/60">It shows once a day for each customer’s phone, only between these dates.</p>
                                <div className="grid grid-cols-2 gap-3">
                                    <Field label="Popup from">
                                        <DateField value={draft.popup_starts_at} onChange={(v) => setDraft({ ...draft, popup_starts_at: v })} />
                                    </Field>
                                    <Field label="Popup until">
                                        <DateField value={draft.popup_ends_at} onChange={(v) => setDraft({ ...draft, popup_ends_at: v })} min={draft.popup_starts_at || undefined} />
                                    </Field>
                                </div>
                                <Field label="Close by itself after (seconds)" hint="Use 0 to keep it open until the customer closes it.">
                                    <input className={inputCls} inputMode="numeric" value={draft.popup_seconds} onChange={(e) => setDraft({ ...draft, popup_seconds: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
                                </Field>
                            </div>
                        )}
                        {draft.link_type === 'whatsapp' && !store.settings.enquiry.enabled && <Notice tone="warn">Turn on the WhatsApp enquiry number in Settings so this banner can open a chat.</Notice>}
                    </div>
                )}
            </Sheet>
        </div>
    );
}
