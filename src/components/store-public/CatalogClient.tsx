'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MapPin, MessageCircle, Phone, SlidersHorizontal, X } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { PublicBanner, PublicCatalog, PublicProduct, Variant } from '@/types/store.types';
import { enquiryMessage, formatMoney, whatsappLink } from '@/lib/storeApi';
import { BannerCarousel, CategoryRail, DetailDrawer, FilterSheet, FilterSidebar, PopupPoster, ProductCard, SearchToggle, SortSelect, ViewToggle, activeFilterCount, emptyFilters, heading, ring, type Filters } from './parts';

/** Warm off-white page, white cards, black as the strong colour, green for discounts. */
const themeVars = {
    '--canvas': '#FCFBF8',
    '--tile': '#F5F2ED',
    '--ink': '#171717',
    '--muted': '#77736E',
    '--line': '#E9E5DF',
    '--accent-soft': '#EFEAE0',
    '--good': '#1B7A3A',
    '--good-soft': '#E3F2E7',
    '--new': '#1E8E4E',
    '--popular': '#C62828',
} as React.CSSProperties;

const track = (slug: string, body: Record<string, unknown>) => {
    api.post(`/store/public/${slug}/events`, body).catch(() => undefined);
};

const SORTS = [
    { value: 'popular', label: 'Popular' },
    { value: 'newest', label: 'Newest' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
];

export default function CatalogClient({ slug }: { slug: string }) {
    const [catalog, setCatalog] = useState<PublicCatalog | null>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
    const [filters, setFilters] = useState<Filters>(emptyFilters);
    const [products, setProducts] = useState<PublicProduct[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [busy, setBusy] = useState(true);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [view, setView] = useState<'grid' | 'list'>('grid');
    const [detail, setDetail] = useState<PublicProduct | null>(null);
    const [search, setSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);

    // ─── Store ───────────────────────────────────────────────────────────
    useEffect(() => {
        let alive = true;
        api.get(`/store/public/${slug}`)
            .then((res) => {
                if (!alive) return;
                setCatalog(res.data.data);
                setStatus('ready');
                if (res.data.data.available) track(slug, { type: 'view' });
            })
            .catch((err) => alive && setStatus(err?.response?.status === 404 ? 'missing' : 'error'));
        return () => {
            alive = false;
        };
    }, [slug]);

    // ─── Products ────────────────────────────────────────────────────────
    const buildParams = useCallback(
        (p: number) => {
            const params: Record<string, string> = { page: String(p), limit: '24', sort: filters.sort };
            if (filters.categories.length) params.category = filters.categories.join(',');
            if (filters.brands.length) params.brand = filters.brands.join(',');
            if (filters.min) params.min = filters.min;
            if (filters.max) params.max = filters.max;
            if (filters.availability.length) params.availability = filters.availability.join(',');
            if (filters.q) params.q = filters.q;
            for (const [id, vals] of Object.entries(filters.attr)) if (vals.length) params[`attr[${id}]`] = vals.join(',');
            return params;
        },
        [filters]
    );

    useEffect(() => {
        if (!catalog?.available) return;
        let alive = true;
        api.get(`/store/public/${slug}/products`, { params: buildParams(1) })
            .then((res) => {
                if (!alive) return;
                setProducts(res.data.data.products);
                setTotal(res.data.data.total);
                setPage(1);
            })
            .catch(() => alive && setProducts([]))
            .finally(() => alive && setBusy(false));
        return () => {
            alive = false;
        };
    }, [slug, catalog?.available, buildParams]);

    useEffect(() => {
        const t = setTimeout(() => setFilters((f) => (f.q === search ? f : { ...f, q: search })), 300);
        return () => clearTimeout(t);
    }, [search]);

    const loadMore = async () => {
        setBusy(true);
        try {
            const res = await api.get(`/store/public/${slug}/products`, { params: buildParams(page + 1) });
            setProducts((prev) => [...prev, ...res.data.data.products]);
            setPage((p) => p + 1);
        } finally {
            setBusy(false);
        }
    };

    const openProductById = useCallback(
        async (id: string) => {
            try {
                setDetail((await api.get(`/store/public/${slug}/products/${id}`)).data.data);
            } catch {
                /* the product may have been removed */
            }
        },
        [slug]
    );

    const runBanner = useCallback(
        (b: PublicBanner) => {
            track(slug, { type: 'banner_click', banner_id: b.id });
            if (b.link_type === 'product') openProductById(b.link_target);
            else if (b.link_type === 'category') {
                setFilters((f) => ({ ...f, categories: [b.link_target], attr: {} }));
                document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
            } else if (b.link_type === 'url') window.open(b.link_target, '_blank', 'noopener,noreferrer');
            else if (b.link_type === 'whatsapp' && catalog?.enquiry) window.open(whatsappLink(catalog.enquiry.number, b.link_target), '_blank', 'noopener,noreferrer');
        },
        [slug, catalog, openProductById]
    );

    const activeCount = activeFilterCount(filters);
    const hasPanel = Boolean(catalog?.filter_panel);

    // Chips for what is currently applied, each removable.
    const chips = useMemo(() => {
        if (!catalog) return [] as { key: string; label: string; remove: () => void }[];
        const out: { key: string; label: string; remove: () => void }[] = [];
        const cur = catalog.store.currency;
        for (const id of filters.categories) out.push({ key: `c${id}`, label: catalog.categories?.find((c) => c.id === id)?.name || 'Category', remove: () => setFilters((f) => ({ ...f, categories: f.categories.filter((x) => x !== id), attr: {} })) });
        for (const id of filters.brands) out.push({ key: `b${id}`, label: catalog.brands?.find((b) => b.id === id)?.name || 'Brand', remove: () => setFilters((f) => ({ ...f, brands: f.brands.filter((x) => x !== id) })) });
        if (filters.min || filters.max) {
            const lo = filters.min ? formatMoney(Number(filters.min), cur) : '';
            const hi = filters.max ? formatMoney(Number(filters.max), cur) : '';
            out.push({ key: 'price', label: lo && hi ? `${lo} to ${hi}` : lo ? `From ${lo}` : `Up to ${hi}`, remove: () => setFilters((f) => ({ ...f, min: '', max: '' })) });
        }
        for (const a of filters.availability) out.push({ key: `s${a}`, label: a === 'in' ? 'In Stock' : 'Out of Stock', remove: () => setFilters((f) => ({ ...f, availability: f.availability.filter((x) => x !== a) })) });
        for (const def of catalog.filters || []) {
            for (const v of filters.attr[def.id] || []) {
                const label = def.type === 'range' ? def.buckets.find((b) => `${b.min}-${b.max ?? ''}` === v)?.label || v : v;
                out.push({ key: `a${def.id}${v}`, label: `${def.name}: ${label}`, remove: () => setFilters((f) => ({ ...f, attr: { ...f.attr, [def.id]: (f.attr[def.id] || []).filter((x) => x !== v) } })) });
            }
        }
        return out;
    }, [catalog, filters]);

    if (status === 'loading') return <Frame><div className="py-40 text-center text-sm text-[var(--muted)]" role="status">Loading store…</div></Frame>;
    if (status === 'missing' || !catalog) return <Frame><Message title="Store not found" body="This link may be wrong, or the store is not open yet. Check the QR code or ask the shop for the right link." /></Frame>;
    if (status === 'error') return <Frame><Message title="Could not load the store" body="Check your connection and refresh the page." /></Frame>;

    const { store } = catalog;
    if (!catalog.available) {
        return (
            <Frame>
                <Message title={`${store.name} is not available right now`} body="The catalog is paused. You can still contact the shop directly.">
                    <div className="mt-7 flex flex-wrap justify-center gap-3">
                        {store.phone && (
                            <a href={`tel:+${store.phone.replace(/\D/g, '')}`} className={cn('inline-flex h-12 items-center gap-2 rounded-2xl bg-[var(--ink)] px-6 text-sm font-bold text-white', ring)}>
                                <Phone className="h-4 w-4" aria-hidden /> Call the shop
                            </a>
                        )}
                        {store.whatsapp && (
                            <a href={whatsappLink(store.whatsapp, 'Hi')} className={cn('inline-flex h-12 items-center gap-2 rounded-2xl border border-[var(--ink)] px-6 text-sm font-bold', ring)}>
                                <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
                            </a>
                        )}
                    </div>
                </Message>
            </Frame>
        );
    }

    const enquiry = catalog.enquiry;
    const pageUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';
    const sendEnquiry = (p: PublicProduct, v: Variant | null = null) => {
        if (!enquiry) return;
        track(slug, { type: 'enquiry', product_id: p.id });
        const name = v ? `${p.name} (${Object.entries(v.options).map(([k, val]) => `${k}: ${val}`).join(', ')})` : p.name;
        const price = v ? (v.price !== null ? v.offer_price ?? v.price : p.offer_price ?? p.price) : p.variants.length ? p.price_from : p.offer_price ?? p.price;
        window.open(whatsappLink(enquiry.number, enquiryMessage(enquiry.template, { name, price, offer_price: null }, store.currency, pageUrl)), '_blank', 'noopener,noreferrer');
    };
    const brandName = (id: string | null) => catalog.brands?.find((b) => b.id === id)?.name;
    const categoryName = (id: string | null) => catalog.categories?.find((c) => c.id === id)?.name;
    const callHref = store.phone ? `tel:+${store.phone.replace(/\D/g, '')}` : '';
    const title = filters.categories.length === 1 ? categoryName(filters.categories[0]) || 'All Products' : 'All Products';
    const iconBtn = cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-white hover:border-[var(--ink)]/40', ring);

    return (
        <Frame>
            {catalog.popup && <PopupPoster slug={slug} popup={catalog.popup} onOpen={runBanner} />}

            <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
                {/* Header: the store name is the wordmark */}
                <header className="flex items-center gap-4 py-4 sm:py-5">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        {store.logo && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={store.logo.thumb} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover sm:h-11 sm:w-11" />
                        )}
                        <h1 className={cn('line-clamp-2 break-words text-[24px] leading-[1.05] sm:text-[34px]', heading)}>{store.name}</h1>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {callHref && (
                            <a href={callHref} aria-label={`Call ${store.name}`} className={iconBtn}>
                                <Phone className="h-[18px] w-[18px]" />
                            </a>
                        )}
                    </div>
                </header>
                {(store.description || store.address) && (
                    <div className="-mt-1 mb-4 max-w-2xl space-y-1 text-sm leading-relaxed text-[var(--muted)]">
                        {store.description && <p>{store.description}</p>}
                        {store.address && (
                            <p className="flex items-start gap-1.5">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {store.address}
                            </p>
                        )}
                    </div>
                )}

                {catalog.banners && catalog.banners.length > 0 && <BannerCarousel banners={catalog.banners} onOpen={runBanner} />}

                {catalog.categories && catalog.categories.length > 0 && (
                    <div className="mt-5">
                        <CategoryRail categories={catalog.categories} selected={filters.categories} onPick={(id) => setFilters((f) => ({ ...f, categories: id ? [id] : [], attr: {} }))} />
                    </div>
                )}

                <div id="products" className="scroll-mt-4 pb-20 pt-6">
                    {/* Title row */}
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                        <h2 className={cn('text-2xl sm:text-[28px]', heading)}>
                            {title} <span className="text-base font-semibold text-[var(--muted)]">{busy && products.length === 0 ? '' : `(${total})`}</span>
                        </h2>
                        <div className="flex w-full items-center gap-2.5 sm:w-auto">
                            {hasPanel && (
                                <button type="button" onClick={() => setSheetOpen(true)} className={cn('h-11 items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-4 text-sm font-bold lg:hidden', searchOpen ? 'hidden sm:flex' : 'flex', ring)}>
                                    <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters
                                    {activeCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--ink)] px-1 text-[11px] font-bold text-white">{activeCount}</span>}
                                </button>
                            )}
                            <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5 sm:flex-none">
                                <SearchToggle open={searchOpen} setOpen={setSearchOpen} value={search} onChange={setSearch} />
                                <div className={cn('shrink-0 items-center gap-2.5', searchOpen ? 'hidden sm:flex' : 'flex')}>
                                    <SortSelect value={filters.sort} onChange={(v) => setFilters((f) => ({ ...f, sort: v as Filters['sort'] }))} options={SORTS} />
                                    <ViewToggle view={view} onChange={setView} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={cn('grid gap-7', hasPanel && 'lg:grid-cols-[260px_minmax(0,1fr)]')}>
                        {hasPanel && (
                            <aside aria-label="Filters" className="hidden lg:block">
                                <FilterSidebar catalog={catalog} filters={filters} setFilters={setFilters} />
                            </aside>
                        )}

                        <section aria-label="Products" className="min-w-0">
                            {chips.length > 0 && (
                                <ul className="mb-4 flex flex-wrap gap-2" aria-label="Applied filters">
                                    {chips.map((c) => (
                                        <li key={c.key}>
                                            <button onClick={c.remove} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--ink)] pl-3.5 pr-2.5 text-[13px] font-semibold text-white hover:bg-black/85', ring)} aria-label={`Remove filter ${c.label}`}>
                                                {c.label} <X className="h-3.5 w-3.5" aria-hidden />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {busy && products.length === 0 ? (
                                <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4" aria-hidden>
                                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                                        <li key={i} className="aspect-[3/4] animate-pulse rounded-[18px] bg-white" />
                                    ))}
                                </ul>
                            ) : products.length === 0 ? (
                                <div className="rounded-[22px] border border-dashed border-[var(--ink)]/20 px-6 py-16 text-center">
                                    <p className={cn('text-2xl', heading)}>Nothing matches</p>
                                    <p className="mt-2 text-sm text-[var(--muted)]">Try removing a filter or searching for something else.</p>
                                    {(activeCount > 0 || filters.q) && (
                                        <button onClick={() => { setFilters(emptyFilters); setSearch(''); }} className={cn('mt-6 h-11 rounded-2xl bg-[var(--ink)] px-6 text-sm font-bold text-white', ring)}>
                                            Clear everything
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <ul className={cn('grid gap-3 sm:gap-4', view === 'grid' ? (hasPanel ? 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-2 md:grid-cols-4 xl:grid-cols-5') : 'grid-cols-1')}>
                                    {products.map((p) => (
                                        <li key={p.id}>
                                            <ProductCard product={p} view={view} currency={store.currency} brand={brandName(p.brand_id)} category={categoryName(p.category_id)} onOpen={() => setDetail(p)} onEnquire={enquiry?.show_on_card ? () => sendEnquiry(p) : undefined} />
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {products.length < total && (
                                <div className="mt-10 flex justify-center">
                                    <button onClick={loadMore} disabled={busy} className={cn('h-12 rounded-2xl border border-[var(--ink)] px-9 text-sm font-bold hover:bg-[var(--ink)] hover:text-white disabled:opacity-50', ring)}>
                                        {busy ? 'Loading…' : 'Show more'}
                                    </button>
                                </div>
                            )}
                        </section>
                    </div>
                </div>

                <footer className="border-t border-[var(--line)] py-8 text-center text-xs text-[var(--muted)]">
                    Powered by{' '}
                    <a href="https://www.mochingo.com" className="font-semibold underline underline-offset-2" target="_blank" rel="noreferrer">
                        Mochingo
                    </a>
                </footer>
            </div>

            {enquiry?.floating && (
                <a
                    href={whatsappLink(enquiry.number, `Hi, I'm looking at ${store.name}.`)}
                    onClick={() => track(slug, { type: 'enquiry' })}
                    target="_blank"
                    rel="noreferrer"
                    className={cn('fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-[#1FA855] px-5 text-sm font-bold text-white shadow-xl', ring)}
                >
                    <MessageCircle className="h-5 w-5" aria-hidden /> Chat
                </a>
            )}

            {hasPanel && <FilterSheet open={sheetOpen} onClose={() => setSheetOpen(false)} catalog={catalog} filters={filters} setFilters={setFilters} count={total} />}
            <DetailDrawer key={detail?.id ?? 'none'} product={detail} onClose={() => setDetail(null)} catalog={catalog} onEnquire={enquiry?.show_on_detail ? sendEnquiry : undefined} />
        </Frame>
    );
}

function Frame({ children }: { children: React.ReactNode }) {
    return (
        <main style={themeVars} className="min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
            {children}
        </main>
    );
}

function Message({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
    return (
        <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
            <h1 className={cn('text-3xl leading-tight', heading)}>{title}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">{body}</p>
            {children}
        </div>
    );
}
