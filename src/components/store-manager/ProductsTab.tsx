'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BrandItem, CategoryItem, FilterItem, MediaView, ProductItem, StoreView } from '@/types/store.types';
import { formatMoney, friendlyError, type StoreClient } from '@/lib/storeApi';
import { Btn, ConfirmButton, Empty, Field, Sheet, Spinner, SwitchRow, Toggle, focusRing, inputCls, textareaCls } from '@/components/store/kit';
import ImageUploader from './ImageUploader';
import VariantsEditor, { emptyVariants, stateFromProduct, variantPayload, variantProblem, type VariantState } from './VariantsEditor';
import { Select } from '@/components/store/inputs';

interface Props {
    client: StoreClient;
    store: StoreView;
    categories: CategoryItem[];
    brands: BrandItem[];
    filters: FilterItem[];
    canEdit: boolean;
    flash: (text: string, tone?: 'ok' | 'bad') => void;
    onChanged: () => void;
    goTo: (tab: string) => void;
}

interface Draft {
    id?: string;
    name: string;
    description: string;
    price: string;
    offer_price: string;
    category_id: string;
    brand_id: string;
    in_stock: boolean;
    is_active: boolean;
    images: MediaView[];
    attributes: Record<string, string[]>;
    vstate: VariantState;
}

/** Lowest and highest price a customer can pay across a product's variants. */
const variantRange = (p: ProductItem): [number, number] => {
    const base = p.offer_price ?? p.price;
    const effs = p.variants.map((v) => (v.price != null ? v.offer_price ?? v.price : base));
    return [Math.min(...effs), Math.max(...effs)];
};

const blank: Draft = { name: '', description: '', price: '', offer_price: '', category_id: '', brand_id: '', in_stock: true, is_active: true, images: [], attributes: {}, vstate: emptyVariants };

export default function ProductsTab({ client, store, categories, brands, filters, canEdit, flash, onChanged, goTo }: Props) {
    const [items, setItems] = useState<ProductItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [stock, setStock] = useState<'all' | 'in' | 'out'>('all');
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await client.list<ProductItem>('products', { search: search || undefined, stock: stock === 'all' ? undefined : stock, limit: 60 });
            setItems(res.items);
            setTotal(res.total);
        } catch (err) {
            flash(friendlyError(err, 'Could not load products.'), 'bad');
        } finally {
            setLoading(false);
        }
    }, [client, search, stock, flash]);

    useEffect(() => {
        const t = setTimeout(load, search ? 250 : 0);
        return () => clearTimeout(t);
    }, [load, search]);

    const used = store.usage?.max_products ?? total;
    const limit = store.limits.max_products;
    const atLimit = used >= limit;
    const cat = (id: string | null) => categories.find((c) => c.id === id)?.name;
    const brand = (id: string | null) => brands.find((b) => b.id === id)?.name;

    const openEdit = (p: ProductItem) =>
        setDraft({
            id: p.id,
            name: p.name,
            description: p.description,
            price: String(p.price),
            offer_price: p.offer_price != null ? String(p.offer_price) : '',
            category_id: p.category_id || '',
            brand_id: p.brand_id || '',
            in_stock: p.in_stock,
            is_active: p.is_active,
            images: p.images,
            attributes: p.attributes || {},
            vstate: stateFromProduct(p.option_names || [], p.variants || []),
        });

    const toggleStock = async (p: ProductItem, inStock: boolean) => {
        setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, in_stock: inStock } : x)));
        try {
            await client.update('products', p.id, { in_stock: inStock });
            flash(inStock ? `${p.name} is back in stock` : `${p.name} marked out of stock`);
        } catch (err) {
            setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, in_stock: !inStock } : x)));
            flash(friendlyError(err), 'bad');
        }
    };

    const save = async () => {
        if (!draft) return;
        const problem = variantProblem(draft.vstate);
        if (problem) return flash(problem, 'bad');
        setSaving(true);
        try {
            const body: Record<string, unknown> = {
                name: draft.name,
                description: draft.description,
                price: draft.price,
                category_id: draft.category_id || null,
                brand_id: draft.brand_id || null,
                in_stock: draft.in_stock,
                is_active: draft.is_active,
                image_ids: draft.images.map((i) => i.id),
                ...variantPayload(draft.vstate),
                attributes: draft.attributes,
            };
            if (store.features.offer_price || draft.offer_price) body.offer_price = draft.offer_price === '' ? null : draft.offer_price;
            if (draft.id) await client.update('products', draft.id, body);
            else await client.create('products', body);
            flash(draft.id ? 'Product saved' : 'Product added');
            setDraft(null);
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
            await client.remove('products', draft.id);
            flash('Product deleted');
            setDraft(null);
            await load();
            onChanged();
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setSaving(false);
        }
    };

    // Filters that apply to the chosen category (or to every category).
    const applicable = filters.filter((f) => f.is_active && (!f.category_id || f.category_id === draft?.category_id));
    const maxPhotos = store.features.multi_images ? store.limits.max_images_per_product : 1;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-mochingo-warm-oat">Products</h2>
                    <p className="text-[13px] text-mochingo-warm-oat/55">
                        {used} of {limit} used
                    </p>
                </div>
                <Btn
                    onClick={() => (atLimit && store.lifecycle.state !== 'draft' && client.scope.kind === 'owner' ? flash(`You have used all ${limit} products. Ask Mochingo for more.`, 'bad') : setDraft({ ...blank }))}
                    disabled={!canEdit}
                >
                    <Plus className="h-4 w-4" aria-hidden /> Add product
                </Btn>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mochingo-warm-oat/40" aria-hidden />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your products" className={cn(inputCls, 'pl-10')} aria-label="Search products" />
                </div>
                <div className="flex gap-1.5" role="group" aria-label="Stock filter">
                    {(['all', 'in', 'out'] as const).map((s) => (
                        <button
                            key={s}
                            onClick={() => setStock(s)}
                            aria-pressed={stock === s}
                            className={cn('h-11 flex-1 rounded-full border px-4 text-sm font-semibold sm:flex-none', focusRing, stock === s ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/12 text-mochingo-warm-oat/70')}
                        >
                            {s === 'all' ? 'All' : s === 'in' ? 'In stock' : 'Out of stock'}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <Spinner />
            ) : items.length === 0 ? (
                <Empty
                    title={search || stock !== 'all' ? 'No products match' : 'No products yet'}
                    body={search || stock !== 'all' ? 'Try a different search or filter.' : 'Add your first product with a photo and price. Customers see it as soon as you save.'}
                    action={!search && stock === 'all' && canEdit ? <Btn onClick={() => setDraft({ ...blank })}>Add your first product</Btn> : undefined}
                />
            ) : (
                <ul className="divide-y divide-white/8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
                    {items.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                            <button onClick={() => canEdit && openEdit(p)} className={cn('flex min-w-0 flex-1 items-center gap-3 text-left', focusRing)} aria-label={`Edit ${p.name}`}>
                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white/8 sm:h-[72px] sm:w-[72px]">
                                    {p.images[0] ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={p.images[0].thumb} alt="" className={cn('h-full w-full object-cover', !p.in_stock && 'opacity-50 grayscale')} />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-[11px] text-mochingo-warm-oat/40">No photo</div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-[15px] font-semibold text-mochingo-warm-oat">{p.name}</p>
                                    <p className="mt-0.5 text-sm tabular-nums text-mochingo-warm-oat/80">
                                        {p.variants?.length
                                            ? (() => {
                                                  const [lo, hi] = variantRange(p);
                                                  return hi > lo ? `${formatMoney(lo, store.currency)} – ${formatMoney(hi, store.currency)}` : formatMoney(lo, store.currency);
                                              })()
                                            : formatMoney(p.offer_price ?? p.price, store.currency)}
                                        {!p.variants?.length && p.offer_price != null && <span className="ml-2 text-xs text-mochingo-warm-oat/40 line-through">{formatMoney(p.price, store.currency)}</span>}
                                    </p>
                                    <p className="mt-0.5 truncate text-xs text-mochingo-warm-oat/45">
                                        {[cat(p.category_id), brand(p.brand_id)].filter(Boolean).join(' · ') || 'No category'}
                                        {p.variants?.length ? ` · ${p.variants.length} option${p.variants.length === 1 ? '' : 's'}` : ''}
                                        {!p.is_active && ' · Hidden'}
                                        {p.edited_by === 'admin' && ' · Edited by Mochingo'}
                                    </p>
                                </div>
                            </button>
                            <div className="flex shrink-0 flex-col items-center gap-1">
                                <Toggle checked={p.in_stock} onChange={(v) => toggleStock(p, v)} label={`${p.name} in stock`} disabled={!canEdit} />
                                <span className={cn('text-[11px] font-semibold', p.in_stock ? 'text-mochingo-warm-oat/60' : 'text-amber-200')}>{p.in_stock ? 'In stock' : 'Out'}</span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <Sheet
                open={Boolean(draft)}
                onClose={() => !saving && setDraft(null)}
                title={draft?.id ? 'Edit product' : 'Add product'}
                footer={
                    draft && (
                        <div className="flex items-center justify-between gap-3">
                            {draft.id ? <ConfirmButton label="Delete" confirmLabel="Tap again to delete" onConfirm={remove} busy={saving} /> : <span />}
                            <Btn onClick={save} busy={saving} disabled={!draft.name.trim() || draft.price === ''}>
                                {draft.id ? 'Save changes' : 'Add product'}
                            </Btn>
                        </div>
                    )
                }
            >
                {draft && (
                    <div className="space-y-5">
                        <Field label={maxPhotos > 1 ? `Photos (up to ${maxPhotos})` : 'Photo'}>
                            <ImageUploader client={client} purpose="product" images={draft.images} max={maxPhotos} onChange={(images) => setDraft({ ...draft, images })} onError={(m) => flash(m, 'bad')} />
                        </Field>
                        <Field label="Name">
                            <input className={inputCls} value={draft.name} maxLength={120} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Full-face helmet, matte black" />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label={`Price (${store.currency})`}>
                                <input className={inputCls} inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value.replace(/[^\d.]/g, '') })} placeholder="0" />
                            </Field>
                            {store.features.offer_price || draft.offer_price ? (
                                <Field label="Offer price" hint="Optional. Must be lower.">
                                    <input className={inputCls} inputMode="decimal" value={draft.offer_price} onChange={(e) => setDraft({ ...draft, offer_price: e.target.value.replace(/[^\d.]/g, '') })} placeholder="—" />
                                </Field>
                            ) : (
                                <div />
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Category">
                                <Select value={draft.category_id} onChange={(v) => setDraft({ ...draft, category_id: v })} placeholder="None" options={[{ value: '', label: 'None' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
                            </Field>
                            <Field label="Brand">
                                <Select value={draft.brand_id} onChange={(v) => setDraft({ ...draft, brand_id: v })} placeholder="None" options={[{ value: '', label: 'None' }, ...brands.map((b) => ({ value: b.id, label: b.name }))]} />
                            </Field>
                        </div>
                        {categories.length === 0 && brands.length === 0 && (
                            <p className="-mt-2 text-xs text-mochingo-warm-oat/55">
                                Add categories and brands first so customers can filter.{' '}
                                <button className="font-semibold text-mochingo-warm-oat underline" onClick={() => { setDraft(null); goTo('organise'); }}>
                                    Go to Categories
                                </button>
                            </p>
                        )}
                        {applicable.map((f) =>
                            f.type === 'range' ? (
                                <Field key={f.id} label={f.unit ? `${f.name} (${f.unit})` : f.name} hint={`Customers filter this by ${f.buckets.map((b) => b.label).slice(0, 3).join(', ')}${f.buckets.length > 3 ? '…' : ''}`}>
                                    <input
                                        className={inputCls}
                                        inputMode="decimal"
                                        value={draft.attributes[f.id]?.[0] ?? ''}
                                        placeholder="Number"
                                        onChange={(e) => setDraft({ ...draft, attributes: { ...draft.attributes, [f.id]: e.target.value.replace(/[^\d.]/g, '') === '' ? [] : [e.target.value.replace(/[^\d.]/g, '')] } })}
                                    />
                                </Field>
                            ) : (
                                <div key={f.id}>
                                    <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">{f.name}</p>
                                    <div className="flex flex-wrap gap-2">
                                        {f.options.map((o) => {
                                            const on = (draft.attributes[f.id] || []).includes(o);
                                            return (
                                                <button
                                                    key={o}
                                                    type="button"
                                                    aria-pressed={on}
                                                    onClick={() => {
                                                        const cur = draft.attributes[f.id] || [];
                                                        setDraft({ ...draft, attributes: { ...draft.attributes, [f.id]: on ? cur.filter((x) => x !== o) : [...cur, o] } });
                                                    }}
                                                    className={cn('h-10 rounded-full border px-4 text-sm font-semibold', focusRing, on ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/15 text-mochingo-warm-oat/75')}
                                                >
                                                    {o}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )
                        )}
                        <VariantsEditor state={draft.vstate} onChange={(vstate) => setDraft({ ...draft, vstate })} currency={store.currency} basePrice={draft.price} offerEnabled={store.features.offer_price} />
                        <Field label="Description" hint="Optional">
                            <textarea className={textareaCls} value={draft.description} maxLength={1500} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                        </Field>
                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            {draft.vstate.axes.length > 0 ? (
                                <div className="py-3.5">
                                    <p className="text-[15px] font-semibold text-mochingo-warm-oat">Stock</p>
                                    <p className="mt-0.5 text-xs text-mochingo-warm-oat/50">Set for each option above. The product shows as out of stock when every option is out.</p>
                                </div>
                            ) : (
                                <SwitchRow title="In stock" description="Turn off to show “Out of stock” to customers." checked={draft.in_stock} onChange={(v) => setDraft({ ...draft, in_stock: v })} />
                            )}
                            <SwitchRow title="Show in catalog" description="Hide it without deleting." checked={draft.is_active} onChange={(v) => setDraft({ ...draft, is_active: v })} />
                        </div>
                    </div>
                )}
            </Sheet>
        </div>
    );
}
