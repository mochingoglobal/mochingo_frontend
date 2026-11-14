/**
 * Link QR engine for the public /qr-generator page ("Link QR": the code holds the link directly,
 * so it never expires and there is nothing to redirect).
 *
 *  - Everything runs client-side: the `qrcode` package builds the module matrix, we draw it on a canvas.
 *  - The module drawing (styles, corner "eyes", logo) lives in renderQrCore().
 *  - renderDesign() wraps that with the optional card effects and frame, and is what the preview and the
 *    downloads use.
 *  - This file is separate from `qrCodeGenerator.ts`, which serves the admin dynamic-QR tools.
 */
import QRCode from 'qrcode';

// ─── Types ───────────────────────────────────────────────────────────────────

export type DotStyle = 'square' | 'rounded' | 'circle' | 'diamond' | 'fluid';
export type EyeFrameStyle = 'square' | 'rounded' | 'circle' | 'leaf';
export type EyeBallStyle = 'square' | 'rounded' | 'circle' | 'diamond';
export type FrameStyle = 'none' | 'outline' | 'bar' | 'badge';
export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H';
export type StylePreset = 'classic' | 'dotted' | 'rounded' | 'fluid';
/** How the chosen look is recorded on the server (kept to a small, stable set). */
export type RecordedPattern = 'square' | 'dotted' | 'rounded' | 'fluid';

export interface QrDesign {
    dotStyle: DotStyle;
    eyeFrame: EyeFrameStyle;
    eyeBall: EyeBallStyle;
    foreground: string;
    background: string;
    /** Colour of the three corner squares; null = same as the foreground. */
    eyeColor: string | null;
    /** Size of each dot relative to its cell (0.8–1). Ignored by the fluid style. */
    dotScale: number;
    /** Logo width as a percentage of the code width. */
    logoSize: number;
    frameStyle: FrameStyle;
    frameText: string;
    frameColor: string;
    /** Rounded corners on the QR card: 0 none, 1 soft, 2 round, 3 extra round. */
    cardRadius: 0 | 1 | 2 | 3;
    outline: boolean;
    shadow: boolean;
    /** Output width in px (the frame and shadow are included in this width). */
    size: number;
    /** Quiet zone around the code, in modules. */
    margin: number;
    errorLevel: QrErrorLevel;
}

export const STYLE_PRESETS: Record<StylePreset, Pick<QrDesign, 'dotStyle' | 'eyeFrame' | 'eyeBall'>> = {
    classic: { dotStyle: 'square', eyeFrame: 'square', eyeBall: 'square' },
    dotted: { dotStyle: 'circle', eyeFrame: 'rounded', eyeBall: 'circle' },
    rounded: { dotStyle: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded' },
    fluid: { dotStyle: 'fluid', eyeFrame: 'leaf', eyeBall: 'rounded' },
};

export const DEFAULT_DESIGN: QrDesign = {
    ...STYLE_PRESETS.classic,
    foreground: '#000000',
    background: '#FFFFFF',
    eyeColor: null,
    dotScale: 1,
    logoSize: 20,
    frameStyle: 'none',
    frameText: 'Scan me',
    frameColor: '#000000',
    cardRadius: 0,
    outline: false,
    shadow: false,
    size: 1024,
    margin: 4,
    errorLevel: 'M',
};

export const SIZE_MIN = 256;
export const SIZE_MAX = 2048;
export const MARGIN_MIN = 2;
export const MARGIN_MAX = 10;
export const DOT_SCALE_MIN = 0.8;
export const LOGO_SIZE_MIN = 10;
export const LOGO_SIZE_MAX = 26;
export const FRAME_TEXT_MAX = 24;

/** The preset that matches the current dot + corner choices, or null when they have been mixed ("custom"). */
export const currentPreset = (d: Pick<QrDesign, 'dotStyle' | 'eyeFrame' | 'eyeBall'>): StylePreset | null => {
    const found = (Object.keys(STYLE_PRESETS) as StylePreset[]).find((k) => {
        const p = STYLE_PRESETS[k];
        return p.dotStyle === d.dotStyle && p.eyeFrame === d.eyeFrame && p.eyeBall === d.eyeBall;
    });
    return found ?? null;
};

export const recordedPattern = (d: Pick<QrDesign, 'dotStyle'>): RecordedPattern =>
    d.dotStyle === 'square' ? 'square' : d.dotStyle === 'circle' ? 'dotted' : d.dotStyle === 'fluid' ? 'fluid' : 'rounded';

// ─── URL handling ────────────────────────────────────────────────────────────

export type UrlCheck = { ok: true; value: string } | { ok: false; error: string };

/**
 * Validates a user-entered URL for encoding.
 * - Only http / https are accepted.
 * - If the user omits the scheme ("example.com/menu") we add "https://" and the UI shows the exact string
 *   being encoded. Nothing else is changed (no trailing slash is added, no query reordering), so what is
 *   scanned is what was typed.
 */
export const checkUrl = (raw: string): UrlCheck => {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: false, error: 'Enter a link to turn into a QR code.' };
    if (/\s/.test(trimmed)) return { ok: false, error: 'The link cannot contain spaces.' };

    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
    // "localhost:3000" / "example.com:8080" look like a scheme to the regex above.
    const looksLikeHostPort = /^[^/?#:]+:\d+([/?#]|$)/.test(trimmed);
    if (hasScheme && !looksLikeHostPort && !/^https?:\/\//i.test(trimmed)) {
        return { ok: false, error: 'Only web links starting with http:// or https:// are supported.' };
    }

    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let parsed: URL;
    try {
        parsed = new URL(candidate);
    } catch {
        return { ok: false, error: 'That does not look like a web link. Try something like https://your-website.com.' };
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, error: 'Only web links starting with http:// or https:// are supported.' };
    }
    const host = parsed.hostname;
    const isLocalOrIp = host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
    if (!isLocalOrIp && !host.includes('.')) {
        return { ok: false, error: 'Enter a full web address, for example https://your-website.com.' };
    }
    if (candidate.length > 2000) {
        return { ok: false, error: 'That link is too long to fit in a QR code (maximum 2000 characters).' };
    }
    return { ok: true, value: candidate };
};

// ─── Colour helpers ──────────────────────────────────────────────────────────

/** Accepts #RGB or #RRGGBB (with or without #). Returns normalised #RRGGBB or null. */
export const normalizeHex = (input: string): string | null => {
    const v = input.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(v)) {
        return `#${v.split('').map((c) => c + c).join('')}`.toUpperCase();
    }
    if (/^[0-9a-f]{6}$/i.test(v)) return `#${v}`.toUpperCase();
    return null;
};

const luminance = (hex: string): number => {
    const n = parseInt(hex.slice(1), 16);
    const channel = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};

export const contrastRatio = (a: string, b: string): number => {
    const la = luminance(a);
    const lb = luminance(b);
    const [hi, lo] = la > lb ? [la, lb] : [lb, la];
    return (hi + 0.05) / (lo + 0.05);
};

/** Black or off-white, whichever reads better on the given colour. */
const textOn = (bg: string): string => (luminance(bg) > 0.35 ? '#000000' : '#F2EDE7');

export interface Reliability {
    level: 'excellent' | 'good' | 'check';
    /** Plain-language reasons, most important first. */
    notes: string[];
}

/** A plain-language scan-reliability check based on the choices that affect how well phones can read the code. */
export const assessReliability = (d: QrDesign, hasLogo: boolean): Reliability => {
    const must: string[] = [];
    const nice: string[] = [];

    if (luminance(d.foreground) > luminance(d.background)) {
        must.push('The code is lighter than its background. Some scanner apps cannot read this. Use a dark code on a light background.');
    } else {
        const c = contrastRatio(d.foreground, d.background);
        if (c < 3) must.push('The colours are too close together. Pick a darker code or a lighter background.');
        else if (c < 4.5) nice.push('The contrast is a little low. Darker colours scan more reliably.');
    }
    if (d.eyeColor) {
        if (luminance(d.eyeColor) > luminance(d.background) || contrastRatio(d.eyeColor, d.background) < 3) {
            must.push('The corner squares do not stand out from the background. Pick a darker corner colour.');
        }
    }
    if (d.margin < MARGIN_MIN + 1) nice.push('The blank border is very thin. Scanners need some space around the code.');
    if (hasLogo && d.logoSize > 22) nice.push('A large logo covers part of the code. Keep it under about 22% if you can.');
    if (d.dotStyle !== 'fluid' && d.dotScale < 0.9) nice.push('Small dots are harder to read. Test the code with your phone.');

    const notes = [...must, ...nice];
    return { level: must.length ? 'check' : nice.length ? 'good' : 'excellent', notes };
};

/** @deprecated kept for existing callers: the first plain warning for a colour pair, or null. */
export const scanWarning = (foreground: string, background: string): string | null => {
    const r = assessReliability({ ...DEFAULT_DESIGN, foreground, background }, false);
    return r.level === 'check' ? r.notes[0] : null;
};

// ─── Error correction with a logo ────────────────────────────────────────────

const EC_ORDER: QrErrorLevel[] = ['L', 'M', 'Q', 'H'];

/** A logo hides part of the code, so error correction is raised automatically to keep it readable. */
export const effectiveErrorLevel = (d: Pick<QrDesign, 'errorLevel' | 'logoSize'>, hasLogo: boolean): QrErrorLevel => {
    if (!hasLogo) return d.errorLevel;
    const need: QrErrorLevel = d.logoSize > 20 ? 'H' : 'Q';
    return EC_ORDER.indexOf(d.errorLevel) >= EC_ORDER.indexOf(need) ? d.errorLevel : need;
};

// ─── Drawing: modules ────────────────────────────────────────────────────────

const inFinder = (row: number, col: number, count: number): boolean =>
    (row < 7 && col < 7) || (row < 7 && col >= count - 7) || (row >= count - 7 && col < 7);

/**
 * Centres (row, col) of the QR alignment patterns for a given symbol version.
 * Same layout rules as the QR spec; the three that would overlap a finder pattern are omitted.
 */
const alignmentCenters = (version: number, count: number): [number, number][] => {
    if (version < 2) return [];
    const posCount = Math.floor(version / 7) + 2;
    const interval = count === 145 ? 26 : Math.ceil((count - 13) / (2 * posCount - 2)) * 2;
    const positions = [count - 7];
    for (let i = 1; i < posCount - 1; i++) positions[i] = positions[i - 1] - interval;
    positions.push(6);
    positions.reverse();

    const last = positions.length - 1;
    const centers: [number, number][] = [];
    for (let i = 0; i <= last; i++) {
        for (let j = 0; j <= last; j++) {
            if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
            centers.push([positions[i], positions[j]]);
        }
    }
    return centers;
};

type Ctx = CanvasRenderingContext2D;

const roundRectFill = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
};

const diamondFill = (ctx: Ctx, cx: number, cy: number, half: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half, cy);
    ctx.lineTo(cx, cy + half);
    ctx.lineTo(cx - half, cy);
    ctx.closePath();
    ctx.fill();
};

const circleFill = (ctx: Ctx, cx: number, cy: number, r: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
};

interface Neighbours {
    t: boolean;
    r: boolean;
    b: boolean;
    l: boolean;
}

const drawDot = (ctx: Ctx, style: DotStyle, x: number, y: number, cell: number, scale: number, n: Neighbours) => {
    if (style === 'fluid') {
        // Dots join their neighbours; only corners that touch no neighbour are rounded.
        const R = cell * 0.5;
        roundRectFill(ctx, x, y, cell, cell, [
            !n.t && !n.l ? R : 0,
            !n.t && !n.r ? R : 0,
            !n.b && !n.r ? R : 0,
            !n.b && !n.l ? R : 0,
        ]);
        return;
    }
    const size = cell * scale;
    const o = (cell - size) / 2;
    switch (style) {
        case 'square':
            ctx.fillRect(x + o, y + o, size, size);
            break;
        case 'rounded':
            roundRectFill(ctx, x + o, y + o, size, size, size * 0.32);
            break;
        case 'circle':
            circleFill(ctx, x + cell / 2, y + cell / 2, size * 0.48);
            break;
        case 'diamond':
            diamondFill(ctx, x + cell / 2, y + cell / 2, size * 0.58);
            break;
    }
};

/** One corner "eye": a 7x7 frame with a 3x3 centre, at pixel position (x, y). */
const drawEye = (
    ctx: Ctx, x: number, y: number, cell: number,
    frame: EyeFrameStyle, ball: EyeBallStyle, eyeColor: string, background: string,
) => {
    const outer = cell * 7;
    const hole = cell * 5;
    ctx.fillStyle = eyeColor;
    switch (frame) {
        case 'square':
            ctx.fillRect(x, y, outer, outer);
            ctx.fillStyle = background;
            ctx.fillRect(x + cell, y + cell, hole, hole);
            break;
        case 'rounded':
            roundRectFill(ctx, x, y, outer, outer, cell * 1.7);
            ctx.fillStyle = background;
            roundRectFill(ctx, x + cell, y + cell, hole, hole, cell * 0.9);
            break;
        case 'circle':
            circleFill(ctx, x + outer / 2, y + outer / 2, outer / 2);
            ctx.fillStyle = background;
            circleFill(ctx, x + outer / 2, y + outer / 2, hole / 2);
            break;
        case 'leaf':
            roundRectFill(ctx, x, y, outer, outer, [cell * 2.2, 0, cell * 2.2, 0]);
            ctx.fillStyle = background;
            roundRectFill(ctx, x + cell, y + cell, hole, hole, [cell * 1.3, 0, cell * 1.3, 0]);
            break;
    }

    ctx.fillStyle = eyeColor;
    const bx = x + cell * 2;
    const by = y + cell * 2;
    const bs = cell * 3;
    switch (ball) {
        case 'square':
            ctx.fillRect(bx, by, bs, bs);
            break;
        case 'rounded':
            roundRectFill(ctx, bx, by, bs, bs, cell * 0.95);
            break;
        case 'circle':
            circleFill(ctx, bx + bs / 2, by + bs / 2, bs / 2);
            break;
        case 'diamond':
            diamondFill(ctx, bx + bs / 2, by + bs / 2, bs * 0.58);
            break;
    }
};

/**
 * Draws the QR code itself (modules, corner eyes and optional logo) on a new square canvas whose width is
 * a whole number of pixels per module, so every module is pixel-aligned and the output stays crisp.
 * Throws if the text is too long to encode at the chosen error-correction level.
 */
export const renderQrCore = (
    text: string,
    d: QrDesign,
    logo: HTMLImageElement | null,
    sizePx: number,
): HTMLCanvasElement => {
    const hasLogo = !!logo;
    const qr = QRCode.create(text, { errorCorrectionLevel: effectiveErrorLevel(d, hasLogo) });
    const count = qr.modules.size;
    const totalModules = count + d.margin * 2;
    // Nearest whole number of pixels per module, so the output is as close to the requested size as possible.
    const cell = Math.max(1, Math.round(sizePx / totalModules));
    const px = cell * totalModules;

    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');

    ctx.fillStyle = d.background;
    ctx.fillRect(0, 0, px, px);

    const origin = d.margin * cell;
    const dark = (row: number, col: number): boolean =>
        row >= 0 && col >= 0 && row < count && col < count && !!qr.modules.get(row, col) && !inFinder(row, col, count);

    // In the dot and diamond styles the small alignment squares are drawn solid: scanners lock on to them,
    // and a ring of separate dots is much harder to find.
    const solidAlignments = d.dotStyle === 'circle' || d.dotStyle === 'diamond' ? alignmentCenters(qr.version, count) : [];
    const inAlignment = (row: number, col: number) =>
        solidAlignments.some(([r, c]) => Math.abs(row - r) <= 2 && Math.abs(col - c) <= 2);

    ctx.fillStyle = d.foreground;
    for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
            if (!dark(row, col) || inAlignment(row, col)) continue;
            drawDot(ctx, d.dotStyle, origin + col * cell, origin + row * cell, cell, d.dotScale, {
                t: dark(row - 1, col),
                r: dark(row, col + 1),
                b: dark(row + 1, col),
                l: dark(row, col - 1),
            });
        }
    }

    const eyeColor = d.eyeColor ?? d.foreground;
    drawEye(ctx, origin, origin, cell, d.eyeFrame, d.eyeBall, eyeColor, d.background);
    drawEye(ctx, origin + (count - 7) * cell, origin, cell, d.eyeFrame, d.eyeBall, eyeColor, d.background);
    drawEye(ctx, origin, origin + (count - 7) * cell, cell, d.eyeFrame, d.eyeBall, eyeColor, d.background);

    for (const [r, c] of solidAlignments) {
        const x = origin + (c - 2) * cell;
        const y = origin + (r - 2) * cell;
        ctx.fillStyle = d.foreground;
        ctx.fillRect(x, y, cell * 5, cell * 5);
        ctx.fillStyle = d.background;
        ctx.fillRect(x + cell, y + cell, cell * 3, cell * 3);
        ctx.fillStyle = d.foreground;
        ctx.fillRect(x + cell * 2, y + cell * 2, cell, cell);
    }

    if (logo && logo.naturalWidth > 0) {
        const content = cell * count;
        const side = content * (d.logoSize / 100);
        const backing = side * 1.2;
        const cx = px / 2;
        const cy = px / 2;
        ctx.fillStyle = d.background;
        roundRectFill(ctx, cx - backing / 2, cy - backing / 2, backing, backing, backing * 0.2);
        const scale = Math.min(side / logo.naturalWidth, side / logo.naturalHeight);
        const w = logo.naturalWidth * scale;
        const h = logo.naturalHeight * scale;
        ctx.drawImage(logo, cx - w / 2, cy - h / 2, w, h);
    }

    return canvas;
};

// ─── Drawing: card effects + frame ───────────────────────────────────────────

const CARD_RADIUS: Record<QrDesign['cardRadius'], number> = { 0: 0, 1: 0.04, 2: 0.08, 3: 0.14 };
const FRAME_PAD = 0.07;
const SHADOW_PAD = 0.07;
const BAND: Record<Exclude<FrameStyle, 'none'>, number> = { outline: 0.17, bar: 0.18, badge: 0.12 };

const fitText = (ctx: Ctx, text: string, maxWidth: number, startSize: number): number => {
    let size = startSize;
    ctx.font = `800 ${size}px Satoshi, Inter, system-ui, Arial, sans-serif`;
    while (size > 8 && ctx.measureText(text).width > maxWidth) {
        size -= 1;
        ctx.font = `800 ${size}px Satoshi, Inter, system-ui, Arial, sans-serif`;
    }
    return size;
};

/**
 * The finished artwork: the QR plus its optional rounded card, outline, shadow and frame with call-to-action
 * text. Its width is close to d.size. The area outside rounded corners or the shadow is transparent.
 */
export const renderDesign = (text: string, d: QrDesign, logo: HTMLImageElement | null): HTMLCanvasElement => {
    const framed = d.frameStyle !== 'none';
    const sp = d.shadow ? SHADOW_PAD : 0;
    const fp = framed ? FRAME_PAD : 0;
    const coreSize = Math.max(64, Math.round(d.size / (1 + 2 * fp + 2 * sp)));
    const qr = renderQrCore(text, d, logo, coreSize);

    if (!framed && !d.shadow && !d.outline && d.cardRadius === 0) return qr;

    const S = qr.width;
    const sPad = Math.round(S * sp);
    const fPad = Math.round(S * fp);
    const band = framed ? Math.round(S * BAND[d.frameStyle as Exclude<FrameStyle, 'none'>]) : 0;
    const radius = Math.round(S * CARD_RADIUS[d.cardRadius]);
    const frameRadius = Math.round(S * 0.08);

    // Layout in px
    const W = S + 2 * fPad + 2 * sPad;
    const innerH = framed
        ? d.frameStyle === 'badge'
            ? S + 2 * fPad + Math.round(band / 2)
            : S + fPad + band + Math.round(fPad * 0.6)
        : S;
    const H = innerH + 2 * sPad;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');

    const shadowOn = () => {
        if (!d.shadow) return;
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = S * 0.035;
        ctx.shadowOffsetY = S * 0.012;
    };
    const shadowOff = () => {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
    };
    const drawQrCard = (x: number, y: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, S, S, radius);
        ctx.clip();
        ctx.drawImage(qr, x, y);
        ctx.restore();
        if (d.outline) {
            const lw = Math.max(2, S * 0.012);
            ctx.strokeStyle = d.foreground;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.roundRect(x + lw / 2, y + lw / 2, S - lw, S - lw, Math.max(0, radius - lw / 2));
            ctx.stroke();
        }
    };

    if (!framed) {
        // Card on its own: shadow first (needs a filled shape), then the QR clipped to the card.
        if (d.shadow) {
            shadowOn();
            ctx.fillStyle = d.background;
            roundRectFill(ctx, sPad, sPad, S, S, radius);
            shadowOff();
        }
        drawQrCard(sPad, sPad);
        return canvas;
    }

    const fx = sPad;
    const fy = sPad;
    const fw = S + 2 * fPad;
    const qx = fx + fPad;
    const qy = fy + fPad;
    const textColor = textOn(d.frameColor);
    const label = d.frameText.trim().slice(0, FRAME_TEXT_MAX) || 'Scan me';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (d.frameStyle === 'outline') {
        const fh = innerH;
        shadowOn();
        ctx.fillStyle = d.background;
        roundRectFill(ctx, fx, fy, fw, fh, frameRadius);
        shadowOff();
        ctx.strokeStyle = d.frameColor;
        ctx.lineWidth = Math.max(3, S * 0.022);
        ctx.beginPath();
        ctx.roundRect(fx + ctx.lineWidth / 2, fy + ctx.lineWidth / 2, fw - ctx.lineWidth, fh - ctx.lineWidth, frameRadius);
        ctx.stroke();
        drawQrCard(qx, qy);
        const size = fitText(ctx, label, fw * 0.84, band * 0.5);
        ctx.font = `800 ${size}px Satoshi, Inter, system-ui, Arial, sans-serif`;
        ctx.fillStyle = d.frameColor;
        ctx.fillText(label, fx + fw / 2, qy + S + band / 2 + fPad * 0.25);
    } else if (d.frameStyle === 'bar') {
        const fh = innerH;
        shadowOn();
        ctx.fillStyle = d.frameColor;
        roundRectFill(ctx, fx, fy, fw, fh, frameRadius);
        shadowOff();
        drawQrCard(qx, qy);
        const size = fitText(ctx, label, fw * 0.84, band * 0.5);
        ctx.font = `800 ${size}px Satoshi, Inter, system-ui, Arial, sans-serif`;
        ctx.fillStyle = textColor;
        ctx.fillText(label, fx + fw / 2, qy + S + band / 2 + fPad * 0.15);
    } else {
        // badge: card with a coloured border and a label pill overlapping its bottom edge
        const cardH = S + 2 * fPad;
        shadowOn();
        ctx.fillStyle = d.background;
        roundRectFill(ctx, fx, fy, fw, cardH, frameRadius);
        shadowOff();
        ctx.strokeStyle = d.frameColor;
        ctx.lineWidth = Math.max(4, S * 0.03);
        ctx.beginPath();
        ctx.roundRect(fx + ctx.lineWidth / 2, fy + ctx.lineWidth / 2, fw - ctx.lineWidth, cardH - ctx.lineWidth, frameRadius);
        ctx.stroke();
        drawQrCard(qx, qy);
        const pillH = band;
        const size = fitText(ctx, label, fw * 0.62, pillH * 0.52);
        ctx.font = `800 ${size}px Satoshi, Inter, system-ui, Arial, sans-serif`;
        const pillW = Math.min(fw * 0.8, ctx.measureText(label).width + pillH * 1.1);
        const pillY = fy + cardH - pillH / 2;
        ctx.fillStyle = d.frameColor;
        roundRectFill(ctx, fx + (fw - pillW) / 2, pillY, pillW, pillH, pillH / 2);
        ctx.fillStyle = textColor;
        ctx.fillText(label, fx + fw / 2, pillY + pillH / 2);
    }
    return canvas;
};

// ─── Export ──────────────────────────────────────────────────────────────────

export type ExportFormat = 'png' | 'jpeg' | 'pdf';

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image file.'))),
            type,
            quality,
        );
    });

/** JPEG has no transparency, so artwork with rounded corners or a shadow is placed on white first. */
const onWhite = (canvas: HTMLCanvasElement): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out;
};

export const buildExportBlob = async (canvas: HTMLCanvasElement, format: ExportFormat, text: string): Promise<Blob> => {
    if (format === 'png') return canvasToBlob(canvas, 'image/png');
    if (format === 'jpeg') return canvasToBlob(onWhite(canvas), 'image/jpeg', 0.95);

    // PDF: A4 page, artwork centred (up to 120 mm wide / 170 mm tall), with the encoded link underneath.
    const { default: jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const ratio = canvas.height / canvas.width;
    const w = Math.min(120, 170 / ratio);
    const h = w * ratio;
    const x = (pageW - w) / 2;
    const y = 50;
    pdf.addImage(onWhite(canvas).toDataURL('image/png'), 'PNG', x, y, w, h, undefined, 'FAST');
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(90, 90, 90);
    const lines = pdf.splitTextToSize(text, pageW - 40) as string[];
    pdf.text(lines.slice(0, 4), pageW / 2, y + h + 12, { align: 'center' });
    return pdf.output('blob');
};

/** A safe file name stem derived from the encoded URL's host. */
export const fileStem = (text: string): string => {
    try {
        const host = new URL(text).hostname.replace(/^www\./, '');
        const safe = host.replace(/[^a-z0-9.-]+/gi, '-').replace(/^-+|-+$/g, '');
        return safe ? `mochingo-qr-${safe}` : 'mochingo-qr';
    } catch {
        return 'mochingo-qr';
    }
};

export const triggerDownload = (blob: Blob, filename: string): void => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
