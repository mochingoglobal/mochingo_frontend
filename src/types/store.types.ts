/** Hand-written types for the catalog (store) API. Keep in sync with mochingo_backend/src/services/store-*.ts. */

export type StoreLimitKey = 'max_products' | 'max_categories' | 'max_brands' | 'max_filters' | 'max_banners' | 'max_images_per_product';
export type StoreFeatureKey = 'banners' | 'popup_banner' | 'whatsapp_enquiry' | 'store_filters' | 'custom_filters' | 'offer_price' | 'multi_images';

export type StoreLimits = Record<StoreLimitKey, number>;
export type StoreFeatures = Record<StoreFeatureKey, boolean>;

export const LIMIT_LABELS: Record<StoreLimitKey, string> = {
    max_products: 'Products',
    max_categories: 'Categories',
    max_brands: 'Brands',
    max_filters: 'Filters',
    max_banners: 'Banners',
    max_images_per_product: 'Photos per product',
};

export const FEATURE_LABELS: Record<StoreFeatureKey, string> = {
    banners: 'Offer banners',
    popup_banner: 'Popup banner',
    whatsapp_enquiry: 'WhatsApp enquiry button',
    store_filters: 'Filters on the store page',
    custom_filters: 'Custom product filters',
    offer_price: 'Offer price',
    multi_images: 'Multiple photos per product',
};

export const LIMIT_KEYS = Object.keys(LIMIT_LABELS) as StoreLimitKey[];
export const FEATURE_KEYS = Object.keys(FEATURE_LABELS) as StoreFeatureKey[];

export type StoreState = 'draft' | 'active' | 'grace' | 'offline' | 'purge_due' | 'suspended';

export interface MediaView {
    id: string;
    thumb: string;
    medium: string;
    full: string;
}

export interface StoreLifecycle {
    state: StoreState;
    days_left: number | null;
    grace_ends_at: string | null;
    purge_at: string | null;
    public_visible: boolean;
    owner_editable: boolean;
}

export interface EnquirySettings {
    enabled: boolean;
    number: string;
    template: string;
    show_on_card: boolean;
    show_on_detail: boolean;
    floating: boolean;
}

export interface FilterDisplay {
    category: boolean;
    brand: boolean;
    price: boolean;
    availability: boolean;
}

export interface StoreView {
    id: string;
    name: string;
    slug: string;
    description: string;
    logo: MediaView | null;
    phone: string;
    whatsapp: string;
    address: string;
    currency: string;
    status: 'draft' | 'active' | 'suspended';
    lifecycle: StoreLifecycle;
    public_url: string;
    limits: StoreLimits;
    features: StoreFeatures;
    plan_id?: string | null;
    plan_name: string;
    starts_at: string | null;
    expires_at: string | null;
    addons: { name: string; added_at: string }[];
    settings: { enquiry: EnquirySettings; filters?: FilterDisplay };
    qr_id: string | null;
    usage?: StoreLimits;
    last_edited_by: { kind: 'owner' | 'admin'; name: string; at: string } | null;
    created_at: string;
    // admin only
    owner_id?: string | null;
    invited_email?: string | null;
    owner?: { id: string; name: string; email: string; phone?: string } | null;
    subscription?: { source: string; payment_ref: string; amount: number; currency: string; history: { at: string; action: string; note: string; by: string }[] };
    audit?: AuditRow[];
    purchases?: PurchaseRow[];
}

export interface PurchaseRow {
    id: string;
    kind: 'initial' | 'renewal' | 'plan_change' | 'addon';
    title: string;
    addon_names: string[];
    amount: number;
    currency: string;
    payment_ref: string;
    limits: Partial<Record<string, number>>;
    features: string[];
    expires_at: string | null;
    by: string;
    at: string;
}

export interface AuditRow {
    id: string;
    actor_kind: 'owner' | 'admin' | 'system';
    actor_name: string;
    action: string;
    detail: Record<string, unknown>;
    at: string;
}

export type ContentKind = 'products' | 'categories' | 'brands' | 'filters' | 'banners';

export interface CategoryItem { id: string; name: string; image: MediaView | null; sort_order: number; is_active: boolean; edited_by: 'owner' | 'admin' }
export interface BrandItem { id: string; name: string; sort_order: number; is_active: boolean; edited_by: 'owner' | 'admin' }
export interface RangeBucket { label: string; min: number; max: number | null }
export interface FilterItem { id: string; name: string; type: 'options' | 'range'; unit: string; options: string[]; buckets: RangeBucket[]; category_id: string | null; is_active: boolean; edited_by: 'owner' | 'admin' }

/** One sellable combination of a product's options, like Size M in Red. */
export interface Variant { key: string; options: Record<string, string>; price: number | null; offer_price: number | null; in_stock: boolean }
export interface ProductItem {
    id: string;
    name: string;
    description: string;
    price: number;
    offer_price: number | null;
    in_stock: boolean;
    option_names: string[];
    variants: Variant[];
    category_id: string | null;
    brand_id: string | null;
    images: MediaView[];
    attributes: Record<string, string[]>;
    is_active: boolean;
    edited_by: 'owner' | 'admin';
}
export type BannerLinkType = 'none' | 'product' | 'category' | 'url' | 'whatsapp';
export interface BannerItem {
    id: string;
    image: MediaView | null;
    link_type: BannerLinkType;
    link_target: string;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
    is_popup: boolean;
    popup_starts_at: string | null;
    popup_ends_at: string | null;
    popup_seconds: number;
    edited_by: 'owner' | 'admin';
}

export interface Plan {
    _id: string;
    name: string;
    description: string;
    price: number;
    currency: string;
    duration_days: number;
    limits: StoreLimits;
    features: StoreFeatures;
    is_bundle: boolean;
    is_active: boolean;
    sort_order: number;
}
export interface Addon {
    _id: string;
    name: string;
    description: string;
    price: number;
    currency: string;
    limit_increments: Partial<StoreLimits>;
    enables_features: StoreFeatureKey[];
    is_active: boolean;
    sort_order: number;
}

export interface StoreRequestRow {
    id: string;
    short_id: string;
    business_name: string;
    contact_name: string;
    phone: string;
    email: string;
    plan_id: string;
    plan_name: string;
    addon_ids: string[];
    addon_names: string[];
    total_amount: number;
    currency: string;
    message: string;
    status: 'pending' | 'approved' | 'rejected';
    store_id: string | null;
    admin_note: string;
    created_at: string;
}

// ─── Public catalog ──────────────────────────────────────────────────────────
export interface PublicBanner { id: string; image: MediaView | null; link_type: BannerLinkType; link_target: string }
export interface PublicProduct {
    id: string;
    name: string;
    description: string;
    price: number;
    offer_price: number | null;
    in_stock: boolean;
    option_names: string[];
    variants: Variant[];
    price_from: number;
    price_to: number;
    is_new: boolean;
    popular: boolean;
    category_id: string | null;
    brand_id: string | null;
    images: MediaView[];
    attributes: Record<string, string[]>;
}
export interface PublicCatalog {
    available: boolean;
    lifecycle?: { state: StoreState; days_left: number | null };
    store: { name: string; slug: string; description?: string; logo?: MediaView | null; phone: string; whatsapp: string; address?: string; currency: string };
    banners?: PublicBanner[];
    popup?: (PublicBanner & { seconds: number; version: string }) | null;
    enquiry?: { number: string; template: string; show_on_card: boolean; show_on_detail: boolean; floating: boolean } | null;
    categories?: { id: string; name: string; count: number; image: MediaView | null }[];
    brands?: { id: string; name: string; count: number }[];
    stock?: { in: number; out: number };
    filters?: { id: string; name: string; type: 'options' | 'range'; unit: string; options: string[]; buckets: RangeBucket[]; category_id: string | null }[];
    /** Which filter sections to show. null = no filter panel for this store. */
    filter_panel?: (FilterDisplay & { custom: boolean }) | null;
    price_range?: { min: number; max: number };
    product_count?: number;
}
