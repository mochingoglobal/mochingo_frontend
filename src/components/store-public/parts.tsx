'use client';

/**
 * Pieces of the public catalog page. Look: warm off-white page, white cards, black as the one strong colour,
 * green for discounts. Colours come from CSS variables set on the page wrapper (see CatalogClient `themeVars`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as Slider from '@radix-ui/react-slider';
import { ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List, MessageCircle, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PublicBanner, PublicCatalog, PublicProduct, Variant } from '@/types/store.types';
import { formatMoney } from '@/lib/storeApi';

export const heading = 'font-extrabold tracking-tight';
export const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

export interface Filters {
    categories: string[];
    brands: string[];
    min: string;
    max: string;
    /** 'in' and/or 'out'. Empty or both = everything. */
    availability: string[];
    q: string;
    sort: 'popular' | 'newest' | 'price_asc' | 'price_desc';
    /** Option filters hold chosen values; number-range filters hold buckets like "100-200". */
    attr: Record<string, string[]>;
}
export const emptyFilters: Filters = { categories: [], brands: [], min: '', max: '', availability: [], q: '', sort: 'popular', attr: {} };

export const activeFilterCount = (f: Filters): number =>
    f.categories.length + f.brands.length + (f.min || f.max ? 1 : 0) + f.availability.length + Object.values(f.attr).reduce((n, v) => n + v.length, 0);

const currencySymbol = (currency: string): string => {
    try {
        return new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value || currency;
    } catch {
        return currency;
    }
};

const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

// ─── Sort ────────────────────────────────────────────────────────────────────

export function SortSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
    return (
        <SelectPrimitive.Root value={value} onValueChange={onChange}>
            <SelectPrimitive.Trigger aria-label="Sort products" className={cn('flex h-11 w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--line)] bg-white text-sm hover:border-[var(--ink)]/40 data-[state=open]:border-[var(--ink)] sm:w-auto sm:justify-start sm:pl-4 sm:pr-3', ring)}>
                <ArrowUpDown className="h-[18px] w-[18px] sm:hidden" aria-hidden />
                <span className="hidden text-[var(--muted)] sm:inline">Sort by:</span>
                <span className="hidden font-bold sm:inline">
                    <SelectPrimitive.Value />
                </span>
                <SelectPrimitive.Icon className="hidden shrink-0 sm:block">
                    <ChevronDown className="h-4 w-4" aria-hidden />
                </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPrimitive.Portal>
                <SelectPrimitive.Content position="popper" sideOffset={6} align="end" className="z-[100] min-w-[220px] overflow-hidden rounded-2xl border border-[var(--line)] bg-white p-1.5 text-[var(--ink)]">
                    <SelectPrimitive.Viewport>
                        {options.map((o) => (
                            <SelectPrimitive.Item key={o.value} value={o.value} className="relative flex min-h-11 cursor-pointer select-none items-center rounded-xl py-2 pl-3.5 pr-10 text-sm outline-none data-[highlighted]:bg-[var(--accent-soft)] data-[state=checked]:font-bold">
                                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                                <SelectPrimitive.ItemIndicator className="absolute right-3.5">
                                    <Check className="h-4 w-4" aria-hidden />
                                </SelectPrimitive.ItemIndicator>
                            </SelectPrimitive.Item>
                        ))}
                    </SelectPrimitive.Viewport>
                </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
    );
}

export function ViewToggle({ view, onChange }: { view: 'grid' | 'list'; onChange: (v: 'grid' | 'list') => void }) {
    return (
        <div className="flex overflow-hidden rounded-xl border border-[var(--line)] bg-white" role="group" aria-label="Layout">
            {([['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']] as const).map(([v, Icon, label]) => (
                <button key={v} type="button" aria-pressed={view === v} aria-label={label} onClick={() => onChange(v)} className={cn('flex h-11 w-11 items-center justify-center transition-colors', ring, view === v ? 'bg-[var(--ink)] text-white' : 'hover:bg-black/[0.04]')}>
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                </button>
            ))}
        </div>
    );
}

// ─── Search (a small icon that expands) ──────────────────────────────────────

export function SearchToggle({ open, setOpen, value, onChange }: { open: boolean; setOpen: (o: boolean) => void; value: string; onChange: (v: string) => void }) {
    const input = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (open) {
            const t = setTimeout(() => input.current?.focus(), 120);
            return () => clearTimeout(t);
        }
    }, [open]);
    const close = () => {
        onChange('');
        setOpen(false);
    };
    return (
        <div role="search" className={cn('flex h-11 shrink-0 items-center overflow-hidden rounded-xl border border-[var(--line)] bg-white transition-[width] duration-300 ease-out focus-within:border-[var(--ink)]', open ? 'w-full sm:w-72' : 'w-11')}>
            <button type="button" aria-label={open ? 'Search products' : 'Open search'} aria-expanded={open} onClick={() => (open ? input.current?.focus() : setOpen(true))} className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-black/[0.04]', ring)}>
                <Search className="h-[18px] w-[18px]" aria-hidden />
            </button>
            <input
                ref={input}
                tabIndex={open ? 0 : -1}
                aria-hidden={!open}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && close()}
                onBlur={() => !value && setOpen(false)}
                placeholder="Search products"
                aria-label="Search products"
                className={cn('h-full min-w-0 flex-1 bg-transparent pr-1 text-[15px] outline-none placeholder:text-[var(--muted)] transition-opacity duration-200', open ? 'opacity-100 delay-100' : 'opacity-0')}
            />
            {open && (
                <button type="button" aria-label="Close search" onMouseDown={(e) => e.preventDefault()} onClick={close} className={cn('mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/[0.06]', ring)}>
                    <X className="h-4 w-4" aria-hidden />
                </button>
            )}
        </div>
    );
}

// ─── Category rail ───────────────────────────────────────────────────────────

export function CategoryRail({ categories, selected, onPick }: { categories: { id: string; name: string }[]; selected: string[]; onPick: (id: string) => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const items = [{ id: '', name: 'All' }, ...categories];
    const active = (id: string) => (id === '' ? selected.length === 0 : selected.length === 1 && selected[0] === id);
    const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
    const arrow = 'hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-white hover:border-[var(--ink)]/40 md:flex';
    return (
        <div className="flex items-center gap-3" role="group" aria-label="Categories">
            <button type="button" aria-label="Scroll categories left" onClick={() => scroll(-1)} className={cn(arrow, ring)}>
                <ChevronLeft className="h-4 w-4" />
            </button>
            <div ref={ref} className="flex min-w-0 flex-1 gap-2.5 overflow-x-auto py-1 [scrollbar-width:none]">
                {items.map((c) => (
                    <button key={c.id || 'all'} type="button" aria-pressed={active(c.id)} onClick={() => onPick(c.id)} className={cn('h-10 shrink-0 rounded-full border px-5 text-sm font-semibold transition-colors', ring, active(c.id) ? 'border-[var(--ink)] bg-[var(--ink)] text-white' : 'border-[var(--line)] bg-white hover:border-[var(--ink)]/40')}>
                        {c.name}
                    </button>
                ))}
            </div>
            <button type="button" aria-label="Scroll categories right" onClick={() => scroll(1)} className={cn(arrow, ring)}>
                <ChevronRight className="h-4 w-4" />
            </button>
        </div>
    );
}

// ─── Filters ─────────────────────────────────────────────────────────────────

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <section className="border-t border-[var(--line)] first:border-t-0">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cn('flex min-h-14 w-full items-center justify-between text-left', ring)}>
                <h3 className="text-[17px] font-bold">{title}</h3>
                <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden />
            </button>
            {open && <div className="pb-5">{children}</div>}
        </section>
    );
}

function CheckRow({ checked, onChange, label, count }: { checked: boolean; onChange: () => void; label: string; count?: number }) {
    return (
        <label className="flex min-h-9 cursor-pointer items-center gap-3 text-[15px]">
            <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-[var(--ink)]/35 bg-white peer-checked:border-[var(--ink)] peer-checked:bg-[var(--ink)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ink)]">
                {checked && <Check className="h-3 w-3 text-white" strokeWidth={3} aria-hidden />}
            </span>
            <span className={cn('min-w-0 flex-1 truncate', checked && 'font-semibold')}>{label}</span>
            {count !== undefined && <span className="shrink-0 tabular-nums text-sm text-[var(--muted)]">({count})</span>}
        </label>
    );
}

function PriceFilter({ range, currency, filters, setFilters }: { range: { min: number; max: number }; currency: string; filters: Filters; setFilters: React.Dispatch<React.SetStateAction<Filters>> }) {
    const lo = Math.floor(range.min);
    const hi = Math.ceil(range.max);
    const step = Math.max(1, Math.round((hi - lo) / 200));
    const cur: [number, number] = [filters.min !== '' ? Math.max(lo, Number(filters.min)) : lo, filters.max !== '' ? Math.min(hi, Number(filters.max)) : hi];
    const [drag, setDrag] = useState<[number, number] | null>(null);
    const shown = drag || cur;
    const symbol = currencySymbol(currency);

    if (!(hi > lo)) return null;
    const commit = (a: number, b: number) => {
        setDrag(null);
        const x = Math.min(a, b);
        const y = Math.max(a, b);
        setFilters((f) => ({ ...f, min: x <= lo ? '' : String(x), max: y >= hi ? '' : String(y) }));
    };
    const box = 'flex h-11 min-w-0 flex-1 items-center gap-1 rounded-xl border border-[var(--line)] bg-white px-3 text-sm font-semibold tabular-nums focus-within:border-[var(--ink)]';
    return (
        <div>
            <Slider.Root className="relative mb-4 mt-1 flex h-6 w-full touch-none select-none items-center" min={lo} max={hi} step={step} value={shown} onValueChange={(v) => setDrag([v[0], v[1]])} onValueCommit={(v) => commit(v[0], v[1])} minStepsBetweenThumbs={1}>
                <Slider.Track className="relative h-1 grow rounded-full bg-[var(--ink)]/15">
                    <Slider.Range className="absolute h-full rounded-full bg-[var(--ink)]" />
                </Slider.Track>
                <Slider.Thumb aria-label="Lowest price" className={cn('block h-5 w-5 rounded-full bg-[var(--ink)] ring-4 ring-white', ring)} />
                <Slider.Thumb aria-label="Highest price" className={cn('block h-5 w-5 rounded-full bg-[var(--ink)] ring-4 ring-white', ring)} />
            </Slider.Root>
            <div className="flex items-center gap-2.5">
                <label className={box}>
                    <span className="text-[var(--muted)]">{symbol}</span>
                    <input aria-label="Lowest price" inputMode="numeric" className="w-full min-w-0 bg-transparent outline-none" value={String(shown[0])} onChange={(e) => setDrag([Number(e.target.value.replace(/\D/g, '')) || 0, shown[1]])} onBlur={() => drag && commit(drag[0], drag[1])} onKeyDown={(e) => e.key === 'Enter' && drag && commit(drag[0], drag[1])} />
                </label>
                <span className="text-[var(--muted)]" aria-hidden>–</span>
                <label className={box}>
                    <span className="text-[var(--muted)]">{symbol}</span>
                    <input aria-label="Highest price" inputMode="numeric" className="w-full min-w-0 bg-transparent outline-none" value={String(shown[1])} onChange={(e) => setDrag([shown[0], Number(e.target.value.replace(/\D/g, '')) || 0])} onBlur={() => drag && commit(drag[0], drag[1])} onKeyDown={(e) => e.key === 'Enter' && drag && commit(drag[0], drag[1])} />
                    {shown[1] >= hi && <span className="text-[var(--muted)]">+</span>}
                </label>
            </div>
        </div>
    );
}

/** The filter sections. Used inside the desktop sidebar and the phone bottom sheet. */
export function FilterSections({ catalog, filters, setFilters }: { catalog: PublicCatalog; filters: Filters; setFilters: React.Dispatch<React.SetStateAction<Filters>> }) {
    const [brandSearch, setBrandSearch] = useState('');
    const panel = catalog.filter_panel;
    const range = catalog.price_range;
    const applicable = (catalog.filters || []).filter((f) => !f.category_id || filters.categories.includes(f.category_id));
    const brands = (catalog.brands || []).filter((b) => b.name.toLowerCase().includes(brandSearch.trim().toLowerCase()));

    return (
        <div>
            {panel?.category && catalog.categories && catalog.categories.length > 0 && (
                <Section title="Category">
                    <div className="space-y-0.5">
                        {catalog.categories.map((c) => (
                            <CheckRow key={c.id} label={c.name} count={c.count} checked={filters.categories.includes(c.id)} onChange={() => setFilters((f) => ({ ...f, categories: toggleIn(f.categories, c.id), attr: {} }))} />
                        ))}
                    </div>
                </Section>
            )}

            {panel?.brand && catalog.brands && catalog.brands.length > 0 && (
                <Section title="Brand">
                    {catalog.brands.length > 6 && (
                        <div className="relative mb-2.5">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden />
                            <input value={brandSearch} onChange={(e) => setBrandSearch(e.target.value)} placeholder="Search brand..." aria-label="Search brands" className="h-11 w-full rounded-xl border border-[var(--line)] bg-white pl-10 pr-3 text-sm placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none" />
                        </div>
                    )}
                    <div className="max-h-56 space-y-0.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {brands.map((b) => (
                            <CheckRow key={b.id} label={b.name} count={b.count} checked={filters.brands.includes(b.id)} onChange={() => setFilters((f) => ({ ...f, brands: toggleIn(f.brands, b.id) }))} />
                        ))}
                        {brands.length === 0 && <p className="py-2 text-sm text-[var(--muted)]">No brand matches “{brandSearch}”.</p>}
                    </div>
                </Section>
            )}

            {panel?.price && range && range.max > range.min && (
                <Section title="Price Range">
                    <PriceFilter range={range} currency={catalog.store.currency} filters={filters} setFilters={setFilters} />
                </Section>
            )}

            {(panel?.custom ? applicable : []).map((f) => (
                <Section key={f.id} title={f.name}>
                    {f.type === 'range' ? (
                        <div className="space-y-0.5">
                            {f.buckets.map((b) => {
                                const token = `${b.min}-${b.max ?? ''}`;
                                return <CheckRow key={token} label={b.label} checked={(filters.attr[f.id] || []).includes(token)} onChange={() => setFilters((cur) => ({ ...cur, attr: { ...cur.attr, [f.id]: toggleIn(cur.attr[f.id] || [], token) } }))} />;
                            })}
                        </div>
                    ) : (
                        <div className="space-y-0.5">
                            {f.options.map((o) => (
                                <CheckRow key={o} label={o} checked={(filters.attr[f.id] || []).includes(o)} onChange={() => setFilters((cur) => ({ ...cur, attr: { ...cur.attr, [f.id]: toggleIn(cur.attr[f.id] || [], o) } }))} />
                            ))}
                        </div>
                    )}
                </Section>
            ))}

            {panel?.availability && (
            <Section title="Availability">
                <div className="space-y-0.5">
                    <CheckRow label="In Stock" count={catalog.stock?.in} checked={filters.availability.includes('in')} onChange={() => setFilters((f) => ({ ...f, availability: toggleIn(f.availability, 'in') }))} />
                    <CheckRow label="Out of Stock" count={catalog.stock?.out} checked={filters.availability.includes('out')} onChange={() => setFilters((f) => ({ ...f, availability: toggleIn(f.availability, 'out') }))} />
                </div>
            </Section>
            )}
        </div>
    );
}

export function FilterSidebar({ catalog, filters, setFilters }: { catalog: PublicCatalog; filters: Filters; setFilters: React.Dispatch<React.SetStateAction<Filters>> }) {
    const n = activeFilterCount(filters);
    return (
        <div className="sticky top-5 max-h-[calc(100dvh-2.5rem)] overflow-y-auto rounded-[20px] border border-[var(--line)] bg-white px-5 pb-1 pt-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center justify-between pb-2">
                <h2 className="text-lg font-extrabold">Filters</h2>
                {n > 0 && (
                    <button type="button" onClick={() => setFilters((f) => ({ ...emptyFilters, q: f.q, sort: f.sort }))} className={cn('rounded text-sm font-semibold underline underline-offset-2', ring)}>
                        Clear All
                    </button>
                )}
            </div>
            <FilterSections catalog={catalog} filters={filters} setFilters={setFilters} />
        </div>
    );
}

/** Phones: slides up from the bottom, leaving a strip of the page showing above it. */
export function FilterSheet({ open, onClose, catalog, filters, setFilters, count }: { open: boolean; onClose: () => void; catalog: PublicCatalog; filters: Filters; setFilters: React.Dispatch<React.SetStateAction<Filters>>; count: number }) {
    const closeRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open, onClose]);
    if (!open) return null;
    const n = activeFilterCount(filters);
    return (
        <div className="fixed inset-0 z-[70] lg:hidden">
            <div className="absolute inset-0 bg-black/35" onClick={onClose} aria-hidden />
            <div role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-x-0 bottom-0 top-14 flex animate-[sheet-up_.3s_ease-out] flex-col rounded-t-[28px] bg-white">
                <div className="grid grid-cols-[48px_1fr_auto] items-center px-4 py-3.5">
                    <button ref={closeRef} type="button" onClick={onClose} aria-label="Close filters" className={cn('flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/[0.06]', ring)}>
                        <X className="h-5 w-5" />
                    </button>
                    <h2 className="text-center text-lg font-extrabold">Filters</h2>
                    <button type="button" disabled={n === 0} onClick={() => setFilters((f) => ({ ...emptyFilters, q: f.q, sort: f.sort }))} className={cn('rounded px-1 text-sm font-semibold underline underline-offset-2 disabled:opacity-40', ring)}>
                        Clear All
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto border-t border-[var(--line)] px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <FilterSections catalog={catalog} filters={filters} setFilters={setFilters} />
                </div>
                <div className="border-t border-[var(--line)] bg-white px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                    <button type="button" onClick={onClose} className={cn('h-14 w-full rounded-2xl bg-[var(--ink)] text-base font-bold text-white', ring)}>
                        Apply Filters ({count})
                    </button>
                </div>
            </div>
            <style>{`@keyframes sheet-up{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}`}</style>
        </div>
    );
}

// ─── Product card ────────────────────────────────────────────────────────────

const percentOff = (price: number, offer: number) => Math.round(((price - offer) / price) * 100);

export function ProductCard({ product: p, currency, brand, category, view, onOpen, onEnquire }: { product: PublicProduct; currency: string; brand?: string; category?: string; view: 'grid' | 'list'; onOpen: () => void; onEnquire?: () => void }) {
    const hasVariants = p.variants.length > 0;
    const from = hasVariants ? p.price_from : p.offer_price ?? p.price;
    const to = hasVariants ? p.price_to : from;
    const isRange = hasVariants && to > from;
    const onOffer = !hasVariants && p.offer_price != null && p.price > 0;
    const sub = [brand, category].filter(Boolean).join(' · ');
    const badge = !p.in_stock ? { text: 'Out of stock', cls: 'bg-[var(--ink)]' } : p.popular ? { text: 'Popular', cls: 'bg-[var(--popular)]' } : p.is_new ? { text: 'New', cls: 'bg-[var(--new)]' } : null;
    const list = view === 'list';
    const priceLabel = isRange ? `${formatMoney(from, currency)} – ${formatMoney(to, currency)}` : formatMoney(from, currency);

    return (
        <article className={cn('group overflow-hidden rounded-[22px] border border-[var(--line)] bg-white', list ? 'flex items-stretch' : 'flex h-full flex-col')}>
            <button onClick={onOpen} className={cn('text-left', ring, list ? 'flex min-w-0 flex-1 items-stretch' : 'block')} aria-label={`${p.name}, ${priceLabel}${p.in_stock ? '' : ', out of stock'}`}>
                {/* The photo sits on a soft tile whose bottom edge is curved */}
                <div className={cn('relative overflow-hidden bg-[var(--tile)]', list ? 'aspect-square w-28 shrink-0 rounded-r-[26px] sm:w-36' : 'aspect-square rounded-b-[28px]')}>
                    {p.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0].medium} alt="" loading="lazy" className={cn('h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]', !p.in_stock && 'opacity-50 grayscale')} />
                    ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">No photo</div>
                    )}
                    {badge && <span className={cn('absolute left-3 top-3 rounded-xl px-3 py-1.5 text-xs font-bold leading-none text-white', badge.cls)}>{badge.text}</span>}
                </div>
                <div className={cn('min-w-0', list ? 'flex flex-1 flex-col justify-center px-4 py-3' : 'px-4 pb-3.5 pt-4')}>
                    <h3 className="line-clamp-2 text-base font-bold leading-snug">{p.name}</h3>
                    {sub && <p className="mt-1 truncate text-[13px] text-[var(--muted)]">{sub}</p>}
                    <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 tabular-nums">
                        <span className="text-xl font-extrabold leading-none">{priceLabel}</span>
                        {onOffer && <span className="text-sm text-[var(--muted)] line-through">{formatMoney(p.price, currency)}</span>}
                        {onOffer && <span className="rounded-full bg-[var(--good-soft)] px-2.5 py-1 text-xs font-bold leading-none text-[var(--good)]">{percentOff(p.price, p.offer_price as number)}% off</span>}
                    </p>
                </div>
            </button>
            {onEnquire && (
                <div className={cn(list ? 'flex shrink-0 items-center pr-4' : 'mt-auto px-4 pb-4')}>
                    <button onClick={onEnquire} aria-label={`${p.in_stock ? 'Enquire' : 'Ask availability'} about ${p.name} on WhatsApp`} className={cn('flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--ink)] text-[13px] font-bold transition-colors hover:bg-[var(--ink)] hover:text-white', ring, list ? 'w-10 sm:w-auto sm:px-4' : 'w-full')}>
                        <MessageCircle className="h-4 w-4" aria-hidden />
                        <span className={list ? 'hidden sm:inline' : ''}>{p.in_stock ? 'Enquire' : 'Ask availability'}</span>
                    </button>
                </div>
            )}
        </article>
    );
}

// ─── Banners ─────────────────────────────────────────────────────────────────

export function BannerCarousel({ banners, onOpen }: { banners: PublicBanner[]; onOpen: (b: PublicBanner) => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    const paused = useRef(false);

    const go = useCallback(
        (i: number) => {
            const el = ref.current;
            if (!el) return;
            const n = (i + banners.length) % banners.length;
            el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
            setIndex(n);
        },
        [banners.length]
    );

    useEffect(() => {
        if (banners.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const t = setInterval(() => !paused.current && go(index + 1), 5500);
        return () => clearInterval(t);
    }, [banners.length, index, go]);

    const arrow = 'absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75 md:h-11 md:w-11';
    return (
        <section aria-roledescription="carousel" aria-label="Offers" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)} onTouchStart={() => (paused.current = true)}>
            <div className="relative">
                <div ref={ref} onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="flex snap-x snap-mandatory overflow-x-auto rounded-[24px] [scrollbar-width:none] md:rounded-[28px]">
                    {banners.map((b, i) => (
                        <div key={b.id} className="w-full shrink-0 snap-center" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${banners.length}`}>
                            <button onClick={() => onOpen(b)} disabled={b.link_type === 'none'} className={cn('block w-full', b.link_type === 'none' && 'cursor-default', ring)} aria-label={b.link_type === 'none' ? `Offer ${i + 1}` : `Open offer ${i + 1}`}>
                                {b.image && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={b.image.full} alt="" className="aspect-[16/8] w-full object-cover md:aspect-[16/6]" fetchPriority={i === 0 ? 'high' : 'auto'} />
                                )}
                            </button>
                        </div>
                    ))}
                </div>
                {banners.length > 1 && (
                    <>
                        <button onClick={() => go(index - 1)} aria-label="Previous offer" className={cn(arrow, 'left-3 md:left-4', ring)}>
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button onClick={() => go(index + 1)} aria-label="Next offer" className={cn(arrow, 'right-3 md:right-4', ring)}>
                            <ChevronRight className="h-5 w-5" />
                        </button>
                        <div className="absolute bottom-2.5 left-5 flex gap-1 md:bottom-4 md:left-8">
                            {banners.map((b, i) => (
                                <button key={b.id} onClick={() => go(i)} aria-label={`Show offer ${i + 1}`} aria-current={i === index} className="flex h-6 w-5 items-center justify-center">
                                    <span className={cn('h-2 rounded-full transition-all', i === index ? 'w-5 bg-white' : 'w-2 bg-white/55')} />
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}

/** Pinned poster shown over the page, once per day per device. */
export function PopupPoster({ slug, popup, onOpen }: { slug: string; popup: NonNullable<PublicCatalog['popup']>; onOpen: (b: PublicBanner) => void }) {
    const [open, setOpen] = useState(false);
    const key = `mochingo-popup:${slug}:${popup.version}`;

    useEffect(() => {
        const today = new Date().toDateString();
        try {
            if (localStorage.getItem(key) === today) return;
            localStorage.setItem(key, today);
        } catch {
            /* storage blocked: it may repeat, which is acceptable */
        }
        const t = setTimeout(() => setOpen(true), 350);
        return () => clearTimeout(t);
    }, [key]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('keydown', onKey);
        const auto = popup.seconds > 0 ? setTimeout(() => setOpen(false), popup.seconds * 1000) : null;
        return () => {
            document.removeEventListener('keydown', onKey);
            if (auto) clearTimeout(auto);
        };
    }, [open, popup.seconds]);

    if (!open || !popup.image) return null;
    const tappable = popup.link_type !== 'none';
    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-5" role="dialog" aria-modal="true" aria-label="Offer">
            <div className="absolute inset-0 bg-black/75" onClick={() => setOpen(false)} aria-hidden />
            <div className="relative w-full max-w-md animate-[popup-in_.3s_ease-out]">
                <button onClick={() => { setOpen(false); if (tappable) onOpen(popup); }} disabled={!tappable} className={cn('block w-full overflow-hidden rounded-[28px] bg-white', !tappable && 'cursor-default', ring)} aria-label={tappable ? 'Open this offer' : 'Offer poster'}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={popup.image.full} alt="" className="max-h-[70dvh] w-full object-contain" />
                </button>
                <button onClick={() => setOpen(false)} aria-label="Close offer" autoFocus className="absolute -top-3 right-0 flex h-11 w-11 -translate-y-full items-center justify-center rounded-full bg-white text-black sm:-right-3 sm:top-0 sm:translate-x-full sm:translate-y-0">
                    <X className="h-5 w-5" />
                </button>
                {popup.seconds > 0 && (
                    <div className="absolute inset-x-6 -bottom-4 h-1 overflow-hidden rounded-full bg-white/30" aria-hidden>
                        <div className="h-full origin-left bg-white" style={{ animation: `popup-timer ${popup.seconds}s linear forwards` }} />
                    </div>
                )}
            </div>
            <style>{`@keyframes popup-in{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}@keyframes popup-timer{from{transform:scaleX(1)}to{transform:scaleX(0)}}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}`}</style>
        </div>
    );
}

// ─── Product detail (right drawer on desktop, bottom sheet on phones) ────────

export function DetailDrawer({ product: p, onClose, catalog, onEnquire }: { product: PublicProduct | null; onClose: () => void; catalog: PublicCatalog; onEnquire?: (p: PublicProduct, v: Variant | null) => void }) {
    const [img, setImg] = useState(0);
    const closeRef = useRef<HTMLButtonElement>(null);
    // Start on the first variant that is in stock.
    const firstOpen = p?.variants.find((v) => v.in_stock) || p?.variants[0] || null;
    const [chosen, setChosen] = useState<Record<string, string>>(firstOpen?.options || {});

    useEffect(() => {
        if (!p) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [p, onClose]);

    if (!p) return null;
    const { currency } = catalog.store;
    const brand = catalog.brands?.find((b) => b.id === p.brand_id)?.name;
    const category = catalog.categories?.find((c) => c.id === p.category_id)?.name;
    const hasVariants = p.variants.length > 0;
    const keyOf = (o: Record<string, string>) => p.option_names.map((n) => `${n}:${o[n]}`).join('|');
    const variant = hasVariants ? p.variants.find((v) => v.key === keyOf(chosen)) || null : null;

    const basePrice = p.price;
    const baseOffer = p.offer_price;
    const price = variant ? (variant.price !== null ? variant.offer_price ?? variant.price : baseOffer ?? basePrice) : baseOffer ?? basePrice;
    const strike = variant ? (variant.price !== null ? (variant.offer_price !== null ? variant.price : null) : baseOffer !== null ? basePrice : null) : baseOffer !== null ? basePrice : null;
    const inStock = hasVariants ? Boolean(variant?.in_stock) : p.in_stock;
    const attrs = Object.entries(p.attributes || {})
        .map(([id, vals]) => {
            const def = catalog.filters?.find((f) => f.id === id);
            return def ? { name: def.name, text: def.type === 'range' ? `${vals[0]}${def.unit ? ` ${def.unit}` : ''}` : vals.join(', ') } : null;
        })
        .filter(Boolean) as { name: string; text: string }[];

    // Is there any in-stock variant with this option value, given the other choices?
    const available = (axis: string, value: string) => p.variants.some((v) => v.options[axis] === value && v.in_stock && p.option_names.every((n) => n === axis || v.options[n] === chosen[n]));

    return (
        <div className="fixed inset-0 z-[70] flex items-end justify-center lg:items-stretch lg:justify-end">
            <div className="absolute inset-0 bg-black/35" onClick={onClose} aria-hidden />
            <div role="dialog" aria-modal="true" aria-label={p.name} className="relative flex max-h-[92dvh] w-full animate-[drawer-in_.28s_ease-out] flex-col rounded-t-[28px] bg-white text-[var(--ink)] lg:max-h-none lg:w-[540px] lg:rounded-l-[32px] lg:rounded-tr-none">
                <div className="flex items-center justify-between px-6 py-4">
                    <p className="min-w-0 truncate text-sm font-semibold text-[var(--muted)]">{[category, brand].filter(Boolean).join(' · ') || 'Product'}</p>
                    <button ref={closeRef} onClick={onClose} aria-label="Close" className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--canvas)] hover:bg-black/10', ring)}>
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                    <div className="overflow-hidden rounded-3xl bg-[var(--tile)]">
                        {p.images[img] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[img].full} alt={p.name} className={cn('aspect-square w-full object-contain', !inStock && 'opacity-60')} />
                        ) : (
                            <div className="flex aspect-square items-center justify-center text-sm text-[var(--muted)]">No photo</div>
                        )}
                    </div>
                    {p.images.length > 1 && (
                        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                            {p.images.map((m, i) => (
                                <button key={m.id} onClick={() => setImg(i)} aria-label={`Photo ${i + 1}`} aria-current={i === img} className={cn('h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2', i === img ? 'border-[var(--ink)]' : 'border-transparent opacity-70')}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={m.thumb} alt="" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}

                    <h2 className={cn('mt-5 text-[26px] leading-tight', heading)}>{p.name}</h2>
                    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                        <span className="text-3xl font-extrabold">{formatMoney(price, currency)}</span>
                        {strike !== null && <span className="text-lg text-[var(--muted)] line-through">{formatMoney(strike, currency)}</span>}
                        {strike !== null && strike > price && <span className="rounded-md bg-[var(--good-soft)] px-2 py-0.5 text-xs font-bold text-[var(--good)]">{percentOff(strike, price)}% off</span>}
                    </p>
                    <p className={cn('mt-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-bold', inStock ? 'bg-[var(--good-soft)] text-[var(--good)]' : 'bg-[var(--ink)] text-white')}>
                        <span className={cn('h-2 w-2 rounded-full', inStock ? 'bg-[var(--good)]' : 'bg-white')} aria-hidden /> {inStock ? 'In stock' : hasVariants && !variant ? 'Not available in this combination' : 'Out of stock'}
                    </p>

                    {hasVariants &&
                        p.option_names.map((axis) => {
                            const values = Array.from(new Set(p.variants.map((v) => v.options[axis])));
                            return (
                                <fieldset key={axis} className="mt-6">
                                    <legend className="mb-2.5 text-sm font-bold">
                                        {axis}: <span className="font-medium text-[var(--muted)]">{chosen[axis]}</span>
                                    </legend>
                                    <div className="flex flex-wrap gap-2">
                                        {values.map((v) => {
                                            const on = chosen[axis] === v;
                                            const ok = available(axis, v);
                                            return (
                                                <button key={v} type="button" aria-pressed={on} onClick={() => setChosen({ ...chosen, [axis]: v })} className={cn('h-11 min-w-11 rounded-full border px-4 text-sm font-semibold transition-colors', ring, on ? 'border-[var(--ink)] bg-[var(--ink)] text-white' : 'border-[var(--line)] bg-white hover:border-[var(--ink)]/40', !ok && !on && 'text-[var(--muted)] line-through decoration-1')}>
                                                    {v}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </fieldset>
                            );
                        })}

                    {attrs.length > 0 && (
                        <dl className="mt-6 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] text-sm">
                            {attrs.map((a) => (
                                <div key={a.name} className="flex gap-4 px-4 py-3">
                                    <dt className="w-28 shrink-0 text-[var(--muted)]">{a.name}</dt>
                                    <dd className="font-semibold">{a.text}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {p.description && <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-[var(--ink)]/80">{p.description}</p>}
                </div>
                {onEnquire && (
                    <div className="border-t border-[var(--line)] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                        <button onClick={() => onEnquire(p, variant)} className={cn('flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--ink)] text-[15px] font-bold text-white hover:bg-black/85', ring)}>
                            <MessageCircle className="h-5 w-5" aria-hidden /> {inStock ? 'Enquire on WhatsApp' : 'Ask when it is back'}
                        </button>
                    </div>
                )}
            </div>
            <style>{`@keyframes drawer-in{from{opacity:0;transform:translateY(32px)}to{opacity:1;transform:none}}@media (min-width:1024px){@keyframes drawer-in{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important}}`}</style>
        </div>
    );
}
