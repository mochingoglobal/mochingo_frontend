/** Colour helpers for cards: contrast checks and readable text colours. Mirrors mochingo_backend/src/utils/colour.util.ts. */

export const HEX = /^#[0-9a-fA-F]{6}$/;
export const isHex = (v: string) => HEX.test(v);

const channels = (hex: string): [number, number, number] => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (c: [number, number, number]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

export const luminance = (hex: string) => {
    const [r, g, b] = channels(hex);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** WCAG contrast ratio (1 to 21). */
export const contrastRatio = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

/** Black or white, whichever reads better on this colour. Used for button labels on a customer's accent colour. */
export const readableOn = (bg: string) => (contrastRatio(bg, '#111111') >= contrastRatio(bg, '#FFFFFF') ? '#111111' : '#FFFFFF');

/** Mixes two colours; t = 0 gives `a`, t = 1 gives `b`. */
export const mix = (a: string, b: string, t: number) => {
    const [ar, ag, ab] = channels(a);
    const [br, bg, bb] = channels(b);
    return toHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
};

/** A very light version of a colour, for card backgrounds that follow the customer's accent. */
export const tint = (color: string, amount = 0.07) => mix('#FFFFFF', color, amount);

/** Moves `color` towards black or white until it reads on `bg` (used when an accent colour is also used as text). */
export const legibleOn = (color: string, bg: string, min = 4.5) => {
    if (contrastRatio(color, bg) >= min) return color;
    const target = luminance(bg) > 0.5 ? '#000000' : '#FFFFFF';
    for (let t = 0.1; t <= 1; t += 0.1) {
        const c = mix(color, target, t);
        if (contrastRatio(c, bg) >= min) return c;
    }
    return target;
};

export const MIN_TEXT_CONTRAST = 4.5;
