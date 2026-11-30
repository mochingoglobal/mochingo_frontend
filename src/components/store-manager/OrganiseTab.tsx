'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BrandItem, CategoryItem, FilterItem, RangeBucket, StoreView } from '@/types/store.types';
import { friendlyError, type StoreClient } from '@/lib/storeApi';
import { Btn, Card, ConfirmButton, Empty, Field, Sheet, SwitchRow, UsageBar, focusRing, inputCls, textareaCls } from '@/components/store/kit';
import { Select } from '@/components/store/inputs';

interface Props {
    client: StoreClient;
    store: StoreView;
    categories: CategoryItem[];
    brands: BrandItem[];
    filters: FilterItem[];
    canEdit: boolean;
    flash: (text: string, tone?: 'ok' | 'bad') => void;
    refresh: () => Promise<void>;
}

/** Categories and brands: tap a name to rename, add with the field at the top. */
function NamedList({ kind, title, hint, items, limit, used, client, canEdit, flash, refresh, singular }: {
    kind: 'categories' | 'brands';
    title: string;
    singular: string;
    hint: string;
    items: (CategoryItem | BrandItem)[];
    limit: number;
    used: number;
    client: StoreClient;
    canEdit: boolean;
    flash: Props['flash'];
    refresh: () => Promise<void>;
}) {
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState<{ id: string; name: string; is_active: boolean } | null>(null);

    const add = async () => {
        if (!name.trim()) return;
        setBusy(true);
        try {
            await client.create(kind, { name });
            setName('');
            await refresh();
            flash(`${singular} added`);
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        if (!editing) return;
        setBusy(true);
        try {
            await client.update(kind, editing.id, { name: editing.name, is_active: editing.is_active });
            setEditing(null);
            await refresh();
            flash('Saved');
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!editing) return;
        setBusy(true);
        try {
            await client.remove(kind, editing.id);
            setEditing(null);
            await refresh();
            flash(`${singular} deleted`);
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card>
            <div className="mb-4">
                <h3 className="text-lg font-bold text-mochingo-warm-oat">{title}</h3>
                <p className="mt-0.5 text-[13px] text-mochingo-warm-oat/55">{hint}</p>
                <div className="mt-3">
                    <UsageBar label={`${title} used`} used={used} limit={limit} />
                </div>
            </div>
            {canEdit && (
                <form
                    className="mb-4 flex gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        add();
                    }}
                >
                    <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={`New ${singular.toLowerCase()} name`} aria-label={`New ${singular.toLowerCase()} name`} />
                    <Btn type="submit" busy={busy} disabled={!name.trim()} aria-label={`Add ${singular.toLowerCase()}`}>
                        <Plus className="h-4 w-4" aria-hidden /> Add
                    </Btn>
                </form>
            )}
            {items.length === 0 ? (
                <p className="py-4 text-center text-sm text-mochingo-warm-oat/50">Nothing here yet.</p>
            ) : (
                <ul className="flex flex-wrap gap-2">
                    {items.map((i) => (
                        <li key={i.id}>
                            <button
                                onClick={() => canEdit && setEditing({ id: i.id, name: i.name, is_active: i.is_active })}
                                className={cn('h-11 rounded-full border px-4 text-sm font-semibold', focusRing, i.is_active ? 'border-white/20 text-mochingo-warm-oat' : 'border-white/10 text-mochingo-warm-oat/40 line-through')}
                            >
                                {i.name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <Sheet
                open={Boolean(editing)}
                onClose={() => setEditing(null)}
                title={`Edit ${singular.toLowerCase()}`}
                footer={
                    <div className="flex items-center justify-between gap-3">
                        <ConfirmButton label="Delete" confirmLabel="Tap again to delete" onConfirm={remove} busy={busy} />
                        <Btn onClick={save} busy={busy} disabled={!editing?.name.trim()}>
                            Save
                        </Btn>
                    </div>
                }
            >
                {editing && (
                    <div className="space-y-4">
                        <Field label="Name">
                            <input className={inputCls} value={editing.name} maxLength={60} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                        </Field>
                        <SwitchRow title="Show in catalog" description="Hidden items stay saved but customers do not see them." checked={editing.is_active} onChange={(v) => setEditing({ ...editing, is_active: v })} />
                    </div>
                )}
            </Sheet>
        </Card>
    );
}

interface FilterDraft {
    id?: string;
    name: string;
    type: 'options' | 'range';
    unit: string;
    options: string;
    ranges: string;
    category_id: string;
}

const blankFilter: FilterDraft = { name: '', type: 'options', unit: '', options: '', ranges: '', category_id: '' };

/** "100-200", "200 - 300", "500+" per line (or comma separated) into buckets. Returns lines it could not read. */
function parseRanges(text: string): { buckets: { min: number; max: number | null }[]; bad: string[] } {
    const buckets: { min: number; max: number | null }[] = [];
    const bad: string[] = [];
    for (const raw of text.split(/[\n,]/)) {
        const t = raw.trim();
        if (!t) continue;
        const range = t.match(/^(\d+(?:\.\d+)?)\s*[-\u2013]\s*(\d+(?:\.\d+)?)$/);
        const open = t.match(/^(\d+(?:\.\d+)?)\s*\+$/);
        if (range && Number(range[2]) > Number(range[1])) buckets.push({ min: Number(range[1]), max: Number(range[2]) });
        else if (open) buckets.push({ min: Number(open[1]), max: null });
        else bad.push(t);
    }
    return { buckets, bad };
}

const bucketLabel = (b: { min: number; max: number | null }, unit: string) => `${b.max === null ? `${b.min}+` : `${b.min}\u2013${b.max}`}${unit ? ` ${unit}` : ''}`;

export default function OrganiseTab({ client, store, categories, brands, filters, canEdit, flash, refresh }: Props) {
    const usage = store.usage;
    const [fDraft, setFDraft] = useState<FilterDraft | null>(null);
    const [gen, setGen] = useState({ from: '', to: '', step: '' });
    const [busy, setBusy] = useState(false);

    const saveFilter = async () => {
        if (!fDraft) return;
        setBusy(true);
        try {
            const parsed = parseRanges(fDraft.ranges);
            if (fDraft.type === 'range' && parsed.bad.length) throw new Error(`Could not read “${parsed.bad[0]}”. Write ranges like 100-200 or 500+.`);
            const body = {
                name: fDraft.name,
                type: fDraft.type,
                unit: fDraft.unit,
                options: fDraft.options.split(/[\n,]/).map((o) => o.trim()).filter(Boolean),
                buckets: parsed.buckets,
                category_id: fDraft.category_id || null,
            };
            if (fDraft.id) await client.update('filters', fDraft.id, body);
            else await client.create('filters', body);
            setFDraft(null);
            await refresh();
            flash('Filter saved');
        } catch (err) {
            flash(err instanceof Error && !('response' in err) ? err.message : friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    const removeFilter = async () => {
        if (!fDraft?.id) return;
        setBusy(true);
        try {
            await client.remove('filters', fDraft.id);
            setFDraft(null);
            await refresh();
            flash('Filter deleted');
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-mochingo-warm-oat">Categories and brands</h2>
            <NamedList kind="categories" singular="Category" title="Categories" hint="Group products, like Helmets or Gloves." items={categories} limit={store.limits.max_categories} used={usage?.max_categories ?? categories.length} client={client} canEdit={canEdit} flash={flash} refresh={refresh} />
            <NamedList kind="brands" singular="Brand" title="Brands" hint="Customers can filter by brand." items={brands} limit={store.limits.max_brands} used={usage?.max_brands ?? brands.length} client={client} canEdit={canEdit} flash={flash} refresh={refresh} />

            <Card>
                <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold text-mochingo-warm-oat">Filters</h3>
                        <p className="mt-0.5 text-[13px] text-mochingo-warm-oat/55">Your own filters, like Size or Helmet type.</p>
                    </div>
                    {store.features.custom_filters && canEdit && (
                        <Btn size="sm" onClick={() => { setGen({ from: '', to: '', step: '' }); setFDraft({ ...blankFilter }); }}>
                            <Plus className="h-4 w-4" aria-hidden /> Add
                        </Btn>
                    )}
                </div>
                {!store.features.custom_filters ? (
                    <Empty title="Filters are not on your plan" body="Ask Mochingo to switch on custom filters for your store." />
                ) : (
                    <>
                        <div className="mb-4">
                            <UsageBar label="Filters used" used={usage?.max_filters ?? filters.length} limit={store.limits.max_filters} />
                        </div>
                        {filters.length === 0 ? (
                            <p className="py-4 text-center text-sm text-mochingo-warm-oat/50">No filters yet.</p>
                        ) : (
                            <ul className="space-y-2">
                                {filters.map((f) => (
                                    <li key={f.id}>
                                        <button
                                            onClick={() => canEdit && setFDraft({ id: f.id, name: f.name, type: f.type || 'options', unit: f.unit || '', options: (f.options || []).join('\n'), ranges: (f.buckets || []).map((b: RangeBucket) => (b.max === null ? `${b.min}+` : `${b.min}-${b.max}`)).join('\n'), category_id: f.category_id || '' })}
                                            className={cn('flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-3 text-left', focusRing)}
                                        >
                                            <span className="min-w-0">
                                                <span className="block font-semibold text-mochingo-warm-oat">{f.name}</span>
                                                <span className="block truncate text-xs text-mochingo-warm-oat/50">
                                                    {f.type === 'range' ? `Ranges: ${(f.buckets || []).map((b: RangeBucket) => b.label).join(', ')}` : f.options.join(', ')}
                                                    {f.category_id && ` · ${categories.find((c) => c.id === f.category_id)?.name ?? ''}`}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </Card>

            <Sheet
                open={Boolean(fDraft)}
                onClose={() => setFDraft(null)}
                title={fDraft?.id ? 'Edit filter' : 'Add filter'}
                footer={
                    <div className="flex items-center justify-between gap-3">
                        {fDraft?.id ? <ConfirmButton label="Delete" confirmLabel="Tap again to delete" onConfirm={removeFilter} busy={busy} /> : <span />}
                        <Btn onClick={saveFilter} busy={busy} disabled={!fDraft?.name.trim() || (fDraft?.type === 'range' ? !fDraft.ranges.trim() : !fDraft?.options.trim())}>
                            Save filter
                        </Btn>
                    </div>
                }
            >
                {fDraft && (
                    <div className="space-y-5">
                        <div>
                            <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">How customers filter</p>
                            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Filter type">
                                {([['options', 'Pick from a list', 'Size, Type, Material'], ['range', 'Number ranges', 'Price, Engine cc, Weight']] as const).map(([t, title, eg]) => (
                                    <button key={t} type="button" aria-pressed={fDraft.type === t} onClick={() => setFDraft({ ...fDraft, type: t })} className={cn('rounded-2xl border p-3 text-left transition-colors', focusRing, fDraft.type === t ? 'border-mochingo-warm-oat bg-white/[0.07]' : 'border-white/12 hover:border-white/30')}>
                                        <span className="block text-[15px] font-semibold">{title}</span>
                                        <span className="mt-0.5 block text-xs text-mochingo-warm-oat/50">{eg}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <Field label="Filter name">
                            <input className={inputCls} value={fDraft.name} maxLength={40} onChange={(e) => setFDraft({ ...fDraft, name: e.target.value })} placeholder={fDraft.type === 'range' ? 'e.g. Engine size' : 'e.g. Size'} />
                        </Field>

                        {fDraft.type === 'options' ? (
                            <Field label="Options" hint="One per line, or separated by commas.">
                                <textarea className={textareaCls} value={fDraft.options} onChange={(e) => setFDraft({ ...fDraft, options: e.target.value })} placeholder={'S\nM\nL\nXL'} />
                            </Field>
                        ) : (
                            <>
                                <Field label="Unit" hint="Optional. Shown next to each range, like cc, kg or km.">
                                    <input className={inputCls} value={fDraft.unit} maxLength={12} onChange={(e) => setFDraft({ ...fDraft, unit: e.target.value })} placeholder="e.g. cc" />
                                </Field>
                                <div className="rounded-2xl border border-white/10 p-3.5">
                                    <p className="text-[13px] font-semibold text-mochingo-warm-oat/80">Make ranges quickly</p>
                                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                                        {([['from', 'From'], ['to', 'Up to'], ['step', 'Step']] as const).map(([k, label]) => (
                                            <input key={k} className={cn(inputCls, 'h-10')} inputMode="decimal" aria-label={label} placeholder={label} value={gen[k]} onChange={(e) => setGen({ ...gen, [k]: e.target.value.replace(/[^\d.]/g, '') })} />
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={!(Number(gen.step) > 0) || !(Number(gen.to) > Number(gen.from || 0))}
                                        onClick={() => {
                                            const from = Number(gen.from || 0), to = Number(gen.to), step = Number(gen.step);
                                            const lines: string[] = [];
                                            for (let a = from; a < to && lines.length < 19; a += step) lines.push(`${a}-${Math.min(a + step, to)}`);
                                            lines.push(`${to}+`);
                                            setFDraft({ ...fDraft, ranges: lines.join('\n') });
                                        }}
                                        className={cn('mt-2.5 h-9 rounded-full border border-white/15 px-4 text-[13px] font-semibold hover:border-white/35 disabled:opacity-40', focusRing)}
                                    >
                                        Create ranges
                                    </button>
                                    <p className="mt-2 text-xs text-mochingo-warm-oat/45">Example: from 0, up to 1000, step 250 gives 0-250, 250-500, 500-750, 750-1000 and 1000+.</p>
                                </div>
                                <Field label="Ranges" hint="One per line: 100-200, 200-300, 500+ (the last one can be open ended).">
                                    <textarea className={textareaCls} value={fDraft.ranges} onChange={(e) => setFDraft({ ...fDraft, ranges: e.target.value })} placeholder={'100-200\n200-300\n300+'} />
                                </Field>
                                {(() => {
                                    const { buckets, bad } = parseRanges(fDraft.ranges);
                                    return (
                                        <div aria-live="polite">
                                            {bad.length > 0 && <p className="mb-2 text-sm font-semibold text-amber-200">Could not read: {bad.join(', ')}</p>}
                                            {buckets.length > 0 && (
                                                <div className="flex flex-wrap gap-2">
                                                    {buckets.map((b, i) => (
                                                        <span key={i} className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold tabular-nums">{bucketLabel(b, fDraft.unit)}</span>
                                                    ))}
                                                </div>
                                            )}
                                            <p className="mt-2 text-xs text-mochingo-warm-oat/45">Each product gets a number for this filter in its details, and customers see it under these ranges.</p>
                                        </div>
                                    );
                                })()}
                            </>
                        )}

                        <Field label="Show for" hint="Pick a category to use this filter only there.">
                            <Select value={fDraft.category_id} onChange={(v) => setFDraft({ ...fDraft, category_id: v })} options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
                        </Field>
                    </div>
                )}
            </Sheet>
        </div>
    );
}
