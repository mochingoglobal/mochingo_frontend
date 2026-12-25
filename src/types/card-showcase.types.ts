import type { CardDesignData } from './card-design.types';

/** An item as the owner manages it (all fields, hidden items included). */
export interface OwnerShowcaseItem {
    id: string;
    title: string;
    description: string;
    category: string;
    /** Which photo button this item belongs to ('' = every button). */
    link_id: string;
    price: string;
    images: string[];
    featured: boolean;
    visible: boolean;
    enquiry_label: string;
    enquiry_url: string;
    sort_order: number;
}

export interface OwnerShowcase {
    template_key: string;
    label: string;
    detail_label: string;
    default_cta: string;
    limits: { max_items: number; max_images: number; title: number; description: number; category: number; price: number; enquiry_label: number };
    items: OwnerShowcaseItem[];
}

export interface ShowcaseCta { label: string; url: string }

/** An item as a visitor sees it. */
export interface PublicShowcaseItem {
    id: string;
    title: string;
    description: string;
    category: string;
    price: string;
    images: string[];
    featured: boolean;
    cta: ShowcaseCta | null;
}

export interface ShowcaseHeader {
    template_key: string;
    card: { qr_token: string; name: string; role: string; location: string; photo_url: string | null };
    design: CardDesignData;
    showcase: { title: string; label: string };
    /** The page-level enquiry button. */
    cta: ShowcaseCta | null;
}

export interface PublicShowcaseList extends ShowcaseHeader { items: PublicShowcaseItem[] }

export interface PublicShowcaseDetail extends ShowcaseHeader {
    item: PublicShowcaseItem;
    position: { index: number; total: number };
    previous_id: string | null;
    next_id: string | null;
}
