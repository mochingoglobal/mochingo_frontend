import type { LinkTextStyle } from '@/types/card-design.types';

export const TEXT_FONT_CHOICES: { value: NonNullable<LinkTextStyle['font']>; label: string }[] = [
    { value: 'serif', label: 'Classic serif' },
    { value: 'sans', label: 'Clean sans' },
    { value: 'script', label: 'Handwritten' },
    { value: 'display', label: 'Elegant' },
    { value: 'lora', label: 'Book serif' },
    { value: 'montserrat', label: 'Modern' },
    { value: 'poppins', label: 'Friendly' },
    { value: 'oswald', label: 'Tall' },
    { value: 'anton', label: 'Poster' },
    { value: 'vibes', label: 'Wedding script' },
];
export const TEXT_WEIGHT_CHOICES: { value: 'regular' | 'medium' | 'bold'; label: string }[] = [
    { value: 'regular', label: 'Light' },
    { value: 'medium', label: 'Normal' },
    { value: 'bold', label: 'Bold' },
];
export const TEXT_SIZE_CHOICES: { value: NonNullable<LinkTextStyle['size']>; label: string }[] = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
];
export const TEXT_COLOUR_PRESETS = ['#FFFFFF', '#F4EFE4', '#E8C77A', '#111111'];

/** The same values the server accepts; an empty result means "use the template's own look". */
export const mergeTextStyle = (current: LinkTextStyle | undefined, patch: Partial<Record<keyof LinkTextStyle, string | undefined>>): LinkTextStyle | undefined => {
    const next: Record<string, string> = { ...(current as Record<string, string> | undefined) };
    for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === '') delete next[k];
        else next[k] = v;
    }
    // The template's own place (beside the photo, centred up and down) is stored as nothing.
    if (next.h === 'right') delete next.h;
    if (next.v === 'middle') delete next.v;
    return Object.keys(next).length ? (next as LinkTextStyle) : undefined;
};
