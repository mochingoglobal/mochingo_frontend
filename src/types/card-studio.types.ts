/** Card Studio (digital card templates and yearly subscriptions). Hand-written to match mochingo_backend. */

import type { ImageSlot, OptionField } from './card-design.types';

export type TemplateKey = 'classic' | 'breeze' | 'olive' | 'nocturne' | 'atlas' | 'pulse' | 'muse' | 'paper';
export type SubscriptionStatus = 'active' | 'scheduled' | 'expired' | 'revoked';
export type UnavailableReason =
    | 'subscription_expired'
    | 'access_revoked'
    | 'subscription_not_started'
    | 'no_subscription'
    | 'template_unavailable';

export interface SubscriptionInfo {
    id: string;
    template_key: string;
    status: SubscriptionStatus;
    starts_at: string;
    expires_at: string;
    days_left: number;
    source: string;
    revoked_at: string | null;
    revoked_reason: string;
}

export interface CatalogTemplate {
    key: TemplateKey;
    name: string;
    tier: 'free' | 'premium';
    description: string;
    price: number;
    currency: string;
    subscription_days: number;
    is_enabled: boolean;
    purchasable: boolean;
    /** false until the template's public design is released; it can be chosen (as a draft) but is not published. */
    renderer_ready: boolean;
    theme_keys: string[];
    default_theme: Record<string, string>;
    /** Quick-pick colours for each colour the template supports. */
    presets: Record<string, string[]>;
    image_slots: ImageSlot[];
    option_fields: OptionField[];
    /** Links on this template can carry a photo. */
    link_images: boolean;
    capabilities: string[];
    showcase: { label: string; detail_label: string; default_cta: string } | null;
    palette: string[];
    subscription: SubscriptionInfo | null;
}

export interface Catalog {
    online_payments_available: boolean;
    dummy_payments: boolean;
    limits: { showcaseItemsPerCardTemplate: number; imagesPerShowcaseItem: number };
    link_rules: { max_links: number; label_max: number; url_max: number; icons: string[]; showcase_published_templates: string[] };
    templates: CatalogTemplate[];
}

export interface CardOrder {
    id: string;
    order_no: string;
    template_key: string;
    kind: 'purchase' | 'renewal';
    status: 'pending' | 'paid' | 'cancelled';
    amount: number;
    currency: string;
    payment_mode: string | null;
    payment_reference: string | null;
    paid_at: string | null;
    created_at: string;
    expires_at: string | null;
}

export interface CheckoutResult {
    order: CardOrder;
    checkout: { type: 'dummy'; signature: string } | Record<string, unknown>;
}

export type DummyOutcome = 'success' | 'failed' | 'cancelled';

/** `GET /api/card/public/:token` */
export interface UnavailableCard {
    available: false;
    unavailable_reason: UnavailableReason;
    support_phone: string;
}

/** Admin screens */
export interface AdminTemplate {
    key: TemplateKey;
    name: string;
    tier: 'free' | 'premium';
    price: number;
    currency: string;
    subscription_days: number;
    is_enabled: boolean;
    subscribers?: { active: number; expired: number; revoked: number; scheduled?: number } | Record<string, number>;
    [k: string]: unknown;
}

export interface AdminSubscription {
    id: string;
    template_key: string;
    status: SubscriptionStatus;
    starts_at: string;
    expires_at: string;
    days_left: number;
    source: string;
    revoked_reason: string;
    user: { id: string; name: string; email: string } | null;
}

export interface AdminEvent {
    id: string;
    action: string;
    template_key: string;
    actor_kind: string;
    actor_name: string;
    reason: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    created_at: string;
}

export interface AdminOrder extends CardOrder {
    user?: { id: string; name: string; email: string } | null;
    fulfilment_error?: string | null;
}

export interface MyCard {
    qr_token: string;
    name?: string;
    role?: string;
    photo_url?: string | null;
    template_key: string;
    template_subscription: SubscriptionInfo | null;
    draft_template_key: string | null;
    draft_template_subscription: SubscriptionInfo | null;
    is_expired: boolean;
    is_blocked: boolean;
    days_left: number;
}
