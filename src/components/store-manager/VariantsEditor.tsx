'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Variant } from '@/types/store.types';
import { Toggle, focusRing, inputCls } from '@/components/store/kit';

export interface Axis {
    name: string;
    values: string[];
}
export interface VariantOverride {
    price: string;
    offer: string;
    in_stock: boolean;
}
/** Editor state. Combinations are the product of the axes, minus the ones the owner removed. */
export interface VariantState {
    axes: Axis[];
    excluded: string[];
    overrides: Record<string, VariantOverride>;
}

export const emptyVariants: VariantState = { axes: [], excluded: [], overrides: {} };

const MAX_COMBOS = 60;
const keyOf = (names: string[], combo: string[]) => names.map((n, i) => `${n}:${combo[i]}`).join('|');

export function combos(axes: Axis[]): { key: string; label: string; options: Record<string, string> }[] {
    const live = axes.filter((a) => a.name.trim() && a.values.length);
    if (!live.length) return [];
    let acc: string[][] = [[]];
    for (const a of live) acc = acc.flatMap((c) => a.values.map((v) => [...c, v]));
    const names = live.map((a) => a.name.trim());
    return acc.map((c) => ({ key: keyOf(names, c), label: c.join(' · '), options: Object.fromEntries(names.map((n, i) => [n, c[i]])) }));
}

/** Rebuilds the editor state from a saved product. */
export function stateFromProduct(optionNames: string[], variants: Variant[]): VariantState {
    if (!variants.length || !optionNames.length) return emptyVariants;
    const axes: Axis[] = optionNames.map((n) => ({ name: n, values: Array.from(new Set(variants.map((v) => v.options[n]))) }));
    const have = new Set(variants.map((v) => v.key));
    const excluded = combos(axes).filter((c) => !have.has(c.key)).map((c) => c.key);
    const overrides: Record<string, VariantOverride> = {};
    for (const v of variants) overrides[v.key] = { price: v.price != null ? String(v.price) : '', offer: v.offer_price != null ? String(v.offer_price) : '', in_stock: v.in_stock };
    return { axes, excluded, overrides };
}

/** The payload fields the API expects. */
export function variantPayload(st: VariantState): { option_names: string[]; variants: Record<string, unknown>[] } {
    const list = combos(st.axes).filter((c) => !st.excluded.includes(c.key));
    return {
        option_names: list.length ? st.axes.filter((a) => a.name.trim() && a.values.length).map((a) => a.name.trim()) : [],
        variants: list.map((c) => {
            const o = st.overrides[c.key];
            return { options: c.options, price: o?.price || null, offer_price: o?.offer || null, in_stock: o ? o.in_stock : true };
        }),
    };
}

export function variantProblem(st: VariantState): string {
    const live = st.axes.filter((a) => a.name.trim() || a.values.length);
    if (!live.length) return '';
    if (live.some((a) => !a.name.trim())) return 'Name each option, like Size or Colour.';
    if (live.some((a) => !a.values.length)) return 'Add at least one value to each option.';
    const names = live.map((a) => a.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) return 'Two options have the same name.';
    const n = combos(st.axes).filter((c) => !st.excluded.includes(c.key)).length;
    if (n > MAX_COMBOS) return `That makes ${n} combinations. The limit is ${MAX_COMBOS}. Remove some values.`;
    return '';
}

function ValueInput({ axis, onAdd }: { axis: Axis; onAdd: (v: string[]) => void }) {
    const [text, setText] = useState('');
    const commit = () => {
        const parts = text.split(/[,\n]/).map((t) => t.trim().slice(0, 40)).filter(Boolean);
        if (parts.length) onAdd(parts);
        setText('');
    };
    return (
        <input
            className={cn(inputCls, 'h-10 flex-1 min-w-[120px]')}
            value={text}
            placeholder={axis.values.length ? 'Add another' : 'Type a value, press Enter'}
            aria-label={`Add a value for ${axis.name || 'this option'}`}
            onChange={(e) => {
                const v = e.target.value;
                if (!v.includes(',')) return setText(v);
                // A comma finishes the value(s) typed so far; anything after it stays in the box.
                const parts = v.split(',');
                const rest = parts.pop() ?? '';
                const done = parts.map((t) => t.trim().slice(0, 40)).filter(Boolean);
                if (done.length) onAdd(done);
                setText(rest);
            }}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    commit();
                }
            }}
            onBlur={commit}
        />
    );
}

export default function VariantsEditor({ state, onChange, currency, basePrice, offerEnabled }: {
    state: VariantState;
    onChange: (s: VariantState) => void;
    currency: string;
    basePrice: string;
    offerEnabled: boolean;
}) {
    const on = state.axes.length > 0;
    const list = combos(state.axes);
    const shown = list.filter((c) => !state.excluded.includes(c.key));
    const problem = variantProblem(state);

    const setAxis = (i: number, patch: Partial<Axis>) => onChange({ ...state, axes: state.axes.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
    const addValues = (i: number, vals: string[]) => setAxis(i, { values: Array.from(new Set([...state.axes[i].values, ...vals])).slice(0, 15) });
    const removeValue = (i: number, v: string) => setAxis(i, { values: state.axes[i].values.filter((x) => x !== v) });
    const setOverride = (key: string, patch: Partial<VariantOverride>) =>
        onChange({ ...state, overrides: { ...state.overrides, [key]: { ...(state.overrides[key] ?? { price: '', offer: '', in_stock: true }), ...patch } } });

    return (
        <section aria-label="Variants" className="rounded-2xl border border-white/10 p-4">
            <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-mochingo-warm-oat">Comes in options</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-mochingo-warm-oat/50">For sizes, colours or other choices. Each combination gets its own stock, and optionally its own price.</p>
                </div>
                <Toggle checked={on} label="Product comes in options" onChange={(v) => onChange(v ? { ...state, axes: [{ name: 'Size', values: [] }] } : emptyVariants)} />
            </div>

            {on && (
                <div className="mt-4 space-y-4">
                    {state.axes.map((a, i) => (
                        <div key={i} className="rounded-xl bg-white/[0.04] p-3">
                            <div className="flex items-center gap-2">
                                <input className={cn(inputCls, 'h-10')} value={a.name} maxLength={30} placeholder="Option name, like Size" aria-label={`Option ${i + 1} name`} onChange={(e) => setAxis(i, { name: e.target.value })} />
                                {state.axes.length > 1 && (
                                    <button type="button" aria-label={`Remove option ${a.name || i + 1}`} onClick={() => onChange({ ...state, axes: state.axes.filter((_, j) => j !== i), excluded: [] })} className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-mochingo-warm-oat/60 hover:bg-white/10', focusRing)}>
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                {a.values.map((v) => (
                                    <span key={v} className="inline-flex h-9 items-center gap-1 rounded-full bg-mochingo-warm-oat pl-3.5 pr-1.5 text-sm font-semibold text-mochingo-rich-black">
                                        {v}
                                        <button type="button" aria-label={`Remove ${v}`} onClick={() => removeValue(i, v)} className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-black/10">
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </span>
                                ))}
                                <ValueInput axis={a} onAdd={(v) => addValues(i, v)} />
                            </div>
                            {/^size$/i.test(a.name.trim()) && a.values.length === 0 && (
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                    {[['S, M, L, XL', ['S', 'M', 'L', 'XL']], ['XS to XXL', ['XS', 'S', 'M', 'L', 'XL', 'XXL']], ['28 to 36', ['28', '30', '32', '34', '36']]].map(([label, vals]) => (
                                        <button key={label as string} type="button" onClick={() => addValues(i, vals as string[])} className={cn('h-8 rounded-full border border-white/15 px-3 text-xs font-semibold text-mochingo-warm-oat/75 hover:border-white/35', focusRing)}>
                                            {label as string}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                    {state.axes.length < 3 && (
                        <button type="button" onClick={() => onChange({ ...state, axes: [...state.axes, { name: state.axes.length === 1 ? 'Colour' : '', values: [] }] })} className={cn('inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-sm font-semibold hover:border-white/35', focusRing)}>
                            <Plus className="h-4 w-4" aria-hidden /> Add another option
                        </button>
                    )}

                    {problem && <p role="alert" className="text-sm font-semibold text-amber-200">{problem}</p>}

                    {!problem && shown.length > 0 && (
                        <div>
                            <p className="mb-2 text-[13px] font-semibold text-mochingo-warm-oat/80">
                                {shown.length} combination{shown.length === 1 ? '' : 's'}
                                <span className="ml-2 font-normal text-mochingo-warm-oat/50">Leave price empty to use {basePrice ? `${currency} ${basePrice}` : 'the product price'}.</span>
                            </p>
                            <ul className="space-y-2">
                                {shown.map((c) => {
                                    const o = state.overrides[c.key] || { price: '', offer: '', in_stock: true };
                                    return (
                                        <li key={c.key} className="rounded-xl border border-white/10 p-3">
                                            <div className="flex items-center justify-between gap-3">
                                                <p className={cn('min-w-0 truncate text-[15px] font-semibold', !o.in_stock && 'text-mochingo-warm-oat/45 line-through')}>{c.label}</p>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <span className="text-xs text-mochingo-warm-oat/55">{o.in_stock ? 'In stock' : 'Out'}</span>
                                                    <Toggle checked={o.in_stock} label={`${c.label} in stock`} onChange={(v) => setOverride(c.key, { in_stock: v })} />
                                                    <button type="button" aria-label={`Remove ${c.label}`} onClick={() => onChange({ ...state, excluded: [...state.excluded, c.key] })} className={cn('flex h-9 w-9 items-center justify-center rounded-full text-mochingo-warm-oat/50 hover:bg-white/10', focusRing)}>
                                                        <X className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>
                                            <div className={cn('mt-2.5 grid gap-2', offerEnabled ? 'grid-cols-2' : 'grid-cols-1')}>
                                                <input className={cn(inputCls, 'h-10')} inputMode="decimal" value={o.price} placeholder={`Price (${basePrice || 'same'})`} aria-label={`${c.label} price`} onChange={(e) => setOverride(c.key, { price: e.target.value.replace(/[^\d.]/g, '') })} />
                                                {offerEnabled && <input className={cn(inputCls, 'h-10')} inputMode="decimal" value={o.offer} placeholder="Offer price" aria-label={`${c.label} offer price`} onChange={(e) => setOverride(c.key, { offer: e.target.value.replace(/[^\d.]/g, '') })} />}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                            {state.excluded.length > 0 && (
                                <button type="button" onClick={() => onChange({ ...state, excluded: [] })} className="mt-2 text-xs font-semibold text-mochingo-warm-oat/60 underline">
                                    Restore {state.excluded.length} removed combination{state.excluded.length === 1 ? '' : 's'}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
