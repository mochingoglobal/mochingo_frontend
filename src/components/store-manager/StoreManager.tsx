'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Package, Layers, Image as ImageIcon, Settings, LayoutDashboard } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BrandItem, CategoryItem, FilterItem, StoreView } from '@/types/store.types';
import { LIMIT_LABELS } from '@/types/store.types';
import { formatDate, friendlyError, storeClient, type StoreScope } from '@/lib/storeApi';
import { Card, Notice, Spinner, UsageBar, focusRing, useFlash } from '@/components/store/kit';
import ProductsTab from './ProductsTab';
import OrganiseTab from './OrganiseTab';
import BannersTab from './BannersTab';
import SettingsTab from './SettingsTab';

type Tab = 'home' | 'products' | 'organise' | 'banners' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof Package }[] = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'organise', label: 'Categories', icon: Layers },
    { id: 'banners', label: 'Banners', icon: ImageIcon },
    { id: 'settings', label: 'Settings', icon: Settings },
];

/**
 * The store editor. Used by the owner (own stores) and by admin (any store, same screens).
 * On phones the tabs are a fixed bar at the bottom; from 768px they sit at the top.
 */
export default function StoreManager({ scope, adminMode = false }: { scope: StoreScope; adminMode?: boolean }) {
    const client = useMemo(() => storeClient(scope), [scope]);
    const [tab, setTab] = useState<Tab>('home');
    const [store, setStore] = useState<StoreView | null>(null);
    const [categories, setCategories] = useState<CategoryItem[]>([]);
    const [brands, setBrands] = useState<BrandItem[]>([]);
    const [filters, setFilters] = useState<FilterItem[]>([]);
    const [error, setError] = useState('');
    const { show, node } = useFlash();

    const loadStore = useCallback(async () => {
        try {
            setStore(await client.detail());
            setError('');
        } catch (err) {
            setError(friendlyError(err, 'Could not load this store.'));
        }
    }, [client]);

    const loadLists = useCallback(async () => {
        try {
            const [c, b, f] = await Promise.all([
                client.list<CategoryItem>('categories'),
                client.list<BrandItem>('brands'),
                client.list<FilterItem>('filters'),
            ]);
            setCategories(c.items);
            setBrands(b.items);
            setFilters(f.items);
        } catch (err) {
            show(friendlyError(err, 'Could not load categories.'), 'bad');
        }
    }, [client, show]);

    const refresh = useCallback(async () => {
        await Promise.all([loadStore(), loadLists()]);
    }, [loadStore, loadLists]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    if (error) return <Notice tone="bad">{error}</Notice>;
    if (!store) return <Spinner label="Loading your store" />;

    const life = store.lifecycle;
    // Admin can always edit; owners only while the plan is active.
    const canEdit = adminMode || life.owner_editable;

    return (
        <div className="pb-24 md:pb-8">
            {/* Tabs: bottom bar on phones, top row from md */}
            <nav
                aria-label="Store sections"
                className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/12 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:mb-6 md:flex md:gap-2 md:border-0 md:bg-transparent md:pb-0"
            >
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => {
                            setTab(id);
                            window.scrollTo({ top: 0 });
                        }}
                        aria-current={tab === id ? 'page' : undefined}
                        className={cn(
                            'flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors md:h-11 md:min-h-0 md:flex-row md:gap-2 md:rounded-full md:border md:px-5 md:text-sm',
                            focusRing,
                            tab === id ? 'text-mochingo-warm-oat md:border-mochingo-warm-oat md:bg-mochingo-warm-oat md:text-mochingo-rich-black' : 'text-mochingo-warm-oat/50 md:border-white/12 md:text-mochingo-warm-oat/75'
                        )}
                    >
                        <Icon className="h-5 w-5 md:h-4 md:w-4" aria-hidden />
                        {label}
                    </button>
                ))}
            </nav>

            <div className="space-y-4">
                {adminMode && <Notice tone="warn">You are editing “{store.name}” as Mochingo support. Changes are saved to the owner’s store and recorded in its history.</Notice>}
                {!adminMode && life.state === 'grace' && <Notice tone="bad">Your plan ended on {formatDate(store.expires_at)}. Customers can still see your store until {formatDate(life.grace_ends_at)}. Renew to keep editing.</Notice>}
                {!adminMode && life.state === 'offline' && <Notice tone="bad">Your store is offline. Your data is kept until {formatDate(life.purge_at)}. Renew to bring it back.</Notice>}
                {!adminMode && life.state === 'suspended' && <Notice tone="bad">This store is suspended. Contact Mochingo to restore it.</Notice>}
                {!adminMode && life.state === 'active' && life.days_left !== null && life.days_left <= 14 && <Notice tone="warn">Your plan ends in {life.days_left} day{life.days_left === 1 ? '' : 's'} on {formatDate(store.expires_at)}. Renew to avoid interruption.</Notice>}

                {tab === 'home' && <Home store={store} go={(t) => setTab(t as Tab)} adminMode={adminMode} />}
                {tab === 'products' && <ProductsTab client={client} store={store} categories={categories} brands={brands} filters={filters} canEdit={canEdit} flash={show} onChanged={loadStore} goTo={(t) => setTab(t as Tab)} />}
                {tab === 'organise' && <OrganiseTab client={client} store={store} categories={categories} brands={brands} filters={filters} canEdit={canEdit} flash={show} refresh={refresh} />}
                {tab === 'banners' && <BannersTab client={client} store={store} categories={categories} canEdit={canEdit} flash={show} onChanged={loadStore} />}
                {tab === 'settings' && <SettingsTab client={client} store={store} canEdit={canEdit} flash={show} onStore={setStore} />}
            </div>
            {node}
        </div>
    );
}

function Home({ store, go, adminMode }: { store: StoreView; go: (t: string) => void; adminMode: boolean }) {
    const usage = store.usage;
    const empty = (usage?.max_products ?? 0) === 0;
    return (
        <div className="space-y-4">
            <Card>
                <p className="text-[13px] text-mochingo-warm-oat/55">Your plan</p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4">
                    <h2 className="text-2xl font-bold text-mochingo-warm-oat">{store.plan_name || 'No plan yet'}</h2>
                    <p className="text-sm text-mochingo-warm-oat/70">
                        {store.expires_at ? (store.lifecycle.days_left !== null && store.lifecycle.days_left >= 0 ? `${store.lifecycle.days_left} days left` : 'Expired') : ''}
                        {store.expires_at && ` · ends ${formatDate(store.expires_at)}`}
                    </p>
                </div>
                {store.addons.length > 0 && <p className="mt-1.5 text-xs text-mochingo-warm-oat/50">Includes: {store.addons.map((a) => a.name).join(', ')}</p>}
                {usage && (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {(['max_products', 'max_categories', 'max_brands'] as const).map((k) => (
                            <UsageBar key={k} label={LIMIT_LABELS[k]} used={usage[k]} limit={store.limits[k]} />
                        ))}
                        {store.features.banners && <UsageBar label={LIMIT_LABELS.max_banners} used={usage.max_banners} limit={store.limits.max_banners} />}
                        {store.features.custom_filters && <UsageBar label={LIMIT_LABELS.max_filters} used={usage.max_filters} limit={store.limits.max_filters} />}
                    </div>
                )}
            </Card>

            {empty && (
                <Card>
                    <h3 className="text-lg font-bold text-mochingo-warm-oat">Get your store ready</h3>
                    <ol className="mt-3 space-y-2 text-sm text-mochingo-warm-oat/75">
                        <li>
                            <button className="font-semibold underline" onClick={() => go('settings')}>Add your logo and WhatsApp number</button>
                        </li>
                        <li>
                            <button className="font-semibold underline" onClick={() => go('organise')}>Create categories and brands</button>
                        </li>
                        <li>
                            <button className="font-semibold underline" onClick={() => go('products')}>Add your first products</button>
                        </li>
                    </ol>
                </Card>
            )}

            {!adminMode && store.last_edited_by?.kind === 'admin' && (
                <p className="px-1 text-xs text-mochingo-warm-oat/50">Last edited by Mochingo support on {formatDate(store.last_edited_by.at)}.</p>
            )}
        </div>
    );
}
