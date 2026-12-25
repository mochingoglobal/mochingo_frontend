/** What a customer can set on a card template. Hand-written to match mochingo_backend/src/services/card-design.service.ts. */

export const LINK_ICONS = [
    'link', 'menu', 'map', 'whatsapp', 'phone', 'mail', 'instagram', 'youtube', 'spotify',
    'calendar', 'briefcase', 'globe', 'shop', 'facebook', 'linkedin', 'behance',
] as const;
export type LinkIconName = (typeof LINK_ICONS)[number];

/** How the text of a photo button looks. Anything left out keeps the template's own look. */
export interface LinkTextStyle {
    font?: 'serif' | 'sans' | 'script' | 'display' | 'lora' | 'montserrat' | 'poppins' | 'oswald' | 'anton' | 'vibes';
    weight?: 'regular' | 'bold';
    color?: string;
    /** Where the text sits across the button. `right` is the template's own place (beside the photo). */
    h?: 'left' | 'center' | 'right';
    v?: 'top' | 'middle' | 'bottom';
    size?: 'small' | 'medium' | 'large';
}

export interface CardLink {
    id: string;
    label: string;
    icon: LinkIconName;
    /** `external`: opens `url`. `showcase`: the template's own showcase page (not published until Phase 4). */
    kind: 'external' | 'showcase';
    url: string;
    visible: boolean;
    /** A photo for the link (templates that support it, e.g. Olive). */
    image?: string;
    text_style?: LinkTextStyle;
}

export interface ImageSlot { key: string; label: string; aspect: string; help?: string }

export type OptionField =
    | { key: string; label: string; type: 'text'; max: number; format?: 'url' | 'hex'; placeholder?: string; help?: string }
    | { key: string; label: string; type: 'select'; choices: { value: string; label: string }[]; default: string; help?: string }
    | { key: string; label: string; type: 'multiselect'; choices: { value: string; label: string }[]; defaults: string[]; help?: string }
    | { key: string; label: string; type: 'stats'; maxItems: number; valueMax: number; labelMax: number; help?: string };

export interface StatRow { value: string; label: string }

/** What one template needs to draw a card, in the same shape for the editor preview and the public page. */
export interface CardDesignData {
    theme: Record<string, string>;
    images: Record<string, string>;
    options: Record<string, unknown>;
    links: CardLink[];
}

/** What is saved for one template. Everything is optional: a template with nothing saved uses its defaults. */
export type TemplateSettings = Partial<CardDesignData>;

export interface ProfileData {
    name: string;
    role: string;
    mobile_number: string;
    email: string;
    website: string;
    instagram: string;
    location: string;
    photo_url: string | null;
}

export const emptyDesign = (): CardDesignData => ({ theme: {}, images: {}, options: {}, links: [] });
