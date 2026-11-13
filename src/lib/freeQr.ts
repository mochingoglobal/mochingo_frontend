/**
 * Free, static QR generation for the public /qr-generator page.
 *
 * - The QR code encodes the text it is given, exactly as given. There is no redirect,
 *   no database record and no Mochingo URL involved.
 * - Everything runs client-side (canvas + the `qrcode` package's matrix builder).
 * - This file is intentionally separate from `qrCodeGenerator.ts`, which serves the
 *   admin / dynamic-QR tooling and must not change.
 */
import QRCode from 'qrcode';

export type QrPattern = 'square' | 'dotted' | 'rounded';
export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H';

export interface FreeQrOptions {
    text: string;
    pattern: QrPattern;
    foreground: string;
    background: string;
    /** Requested output size in px. The real size is the nearest whole-module multiple below it. */
    size: number;
    errorLevel: QrErrorLevel;
    /** Quiet zone, in modules. */
    margin: number;
}

export const DEFAULT_OPTIONS: Omit<FreeQrOptions, 'text'> = {
    pattern: 'square',
    foreground: '#000000',
    background: '#FFFFFF',
    size: 1024,
    errorLevel: 'M',
    margin: 4,
};

export const SIZE_MIN = 256;
export const SIZE_MAX = 2048;
export const MARGIN_MIN = 0;
export const MARGIN_MAX = 10;

// ─── URL handling ───────────────────────────────────────────────────────────────

export type UrlCheck = { ok: true; value: string } | { ok: false; error: string };

/**
 * Validates a user-entered URL for static encoding.
 * - Only http / https are accepted.
 * - If the user omits the scheme ("example.com/menu") we add "https://" and the UI shows
 *   the exact string being encoded. Nothing else about the string is changed (no trailing
 *   slash is added, no query reordering), so what is scanned is what was typed.
 */
export const checkUrl = (raw: string): UrlCheck => {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: false, error: 'Please enter a URL.' };
    if (/\s/.test(trimmed)) return { ok: false, error: 'The URL cannot contain spaces.' };

    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
    // "localhost:3000" / "example.com:8080" look like a scheme to the regex above.
    const looksLikeHostPort = /^[^/?#:]+:\d+([/?#]|$)/.test(trimmed);
    if (hasScheme && !looksLikeHostPort && !/^https?:\/\//i.test(trimmed)) {
        return { ok: false, error: 'Only http:// and https:// links are supported.' };
    }

    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let parsed: URL;
    try {
        parsed = new URL(candidate);
    } catch {
        return { ok: false, error: 'That does not look like a valid URL.' };
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, error: 'Only http:// and https:// links are supported.' };
    }
    const host = parsed.hostname;
    const isLocalOrIp = host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
    if (!isLocalOrIp && !host.includes('.')) {
        return { ok: false, error: 'Enter a full web address, for example https://example.com.' };
    }
    if (candidate.length > 2000) {
        return { ok: false, error: 'That URL is too long to fit in a QR code (max 2000 characters).' };
    }
    return { ok: true, value: candidate };
};

// ─── Colour helpers ─────────────────────────────────────────────────────────────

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

/** Returns a human-readable warning if the colours are likely to scan badly, else null. */
export const scanWarning = (foreground: string, background: string): string | null => {
    if (luminance(foreground) > luminance(background)) {
        return 'Light code on a dark background (inverted) is not read by some scanner apps. Use a dark code on a light background for best results.';
    }
    if (contrastRatio(foreground, background) < 4) {
        return 'Low contrast between the two colours — this QR code may be hard to scan.';
    }
    return null;
};

// ─── Rendering ──────────────────────────────────────────────────────────────────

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

const fillRoundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
};

/**
 * Draws the QR to a new canvas and returns it. Throws if the text is too long to encode.
 * Canvas size = cell * (modules + 2 * margin), where cell is a whole number of pixels so
 * every module is pixel-aligned and the output stays crisp and scannable.
 */
export const renderFreeQr = (opts: FreeQrOptions): HTMLCanvasElement => {
    const qr = QRCode.create(opts.text, { errorCorrectionLevel: opts.errorLevel });
    const count = qr.modules.size;
    const totalModules = count + opts.margin * 2;
    const cell = Math.max(1, Math.floor(opts.size / totalModules));
    const px = cell * totalModules;

    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');

    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, px, px);

    const origin = opts.margin * cell;
    ctx.fillStyle = opts.foreground;

    // In the dotted style the small alignment patterns are drawn as solid squares (like the finders).
    // Scanners lock on to these, and a ring of separate dots is much harder for them to find.
    const solidAlignments = opts.pattern === 'dotted' ? alignmentCenters(qr.version, count) : [];
    const inAlignment = (row: number, col: number) =>
        solidAlignments.some(([r, c]) => Math.abs(row - r) <= 2 && Math.abs(col - c) <= 2);

    // Data modules
    for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
            if (!qr.modules.get(row, col) || inFinder(row, col, count) || inAlignment(row, col)) continue;
            const x = origin + col * cell;
            const y = origin + row * cell;
            if (opts.pattern === 'dotted') {
                ctx.beginPath();
                ctx.arc(x + cell / 2, y + cell / 2, cell * 0.46, 0, Math.PI * 2);
                ctx.fill();
            } else if (opts.pattern === 'rounded') {
                fillRoundRect(ctx, x, y, cell, cell, cell * 0.35);
            } else {
                ctx.fillRect(x, y, cell, cell);
            }
        }
    }

    // Finder (position) patterns — drawn as shapes so they are always solid and recognisable.
    const drawFinder = (col: number, row: number) => {
        const x = origin + col * cell;
        const y = origin + row * cell;
        const outer = cell * 7;
        const ring = cell * 5;
        const inner = cell * 3;
        const round = opts.pattern === 'square' ? 0 : opts.pattern === 'rounded' ? cell * 1.6 : cell * 1.5;
        const innerRound = opts.pattern === 'square' ? 0 : opts.pattern === 'rounded' ? cell * 0.9 : cell * 1.5;

        ctx.fillStyle = opts.foreground;
        if (round) fillRoundRect(ctx, x, y, outer, outer, round);
        else ctx.fillRect(x, y, outer, outer);

        ctx.fillStyle = opts.background;
        if (round) fillRoundRect(ctx, x + cell, y + cell, ring, ring, Math.max(0, round - cell));
        else ctx.fillRect(x + cell, y + cell, ring, ring);

        ctx.fillStyle = opts.foreground;
        if (opts.pattern === 'dotted') {
            ctx.beginPath();
            ctx.arc(x + outer / 2, y + outer / 2, inner / 2, 0, Math.PI * 2);
            ctx.fill();
        } else if (innerRound) {
            fillRoundRect(ctx, x + cell * 2, y + cell * 2, inner, inner, innerRound);
        } else {
            ctx.fillRect(x + cell * 2, y + cell * 2, inner, inner);
        }
    };
    drawFinder(0, 0);
    drawFinder(count - 7, 0);
    drawFinder(0, count - 7);

    for (const [r, c] of solidAlignments) {
        const x = origin + (c - 2) * cell;
        const y = origin + (r - 2) * cell;
        ctx.fillStyle = opts.foreground;
        ctx.fillRect(x, y, cell * 5, cell * 5);
        ctx.fillStyle = opts.background;
        ctx.fillRect(x + cell, y + cell, cell * 3, cell * 3);
        ctx.fillStyle = opts.foreground;
        ctx.fillRect(x + cell * 2, y + cell * 2, cell, cell);
    }

    return canvas;
};

// ─── Export ─────────────────────────────────────────────────────────────────────

export type ExportFormat = 'png' | 'jpeg' | 'pdf';

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image file.'))),
            type,
            quality,
        );
    });

export const buildExportBlob = async (canvas: HTMLCanvasElement, format: ExportFormat, text: string): Promise<Blob> => {
    if (format === 'png') return canvasToBlob(canvas, 'image/png');
    if (format === 'jpeg') return canvasToBlob(canvas, 'image/jpeg', 0.95);

    // PDF: A4 page, QR centred at 100 mm, with the encoded link underneath.
    const { default: jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const qrMm = 100;
    const x = (pageW - qrMm) / 2;
    const y = 60;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, qrMm, qrMm, undefined, 'FAST');
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(90, 90, 90);
    const lines = pdf.splitTextToSize(text, pageW - 40) as string[];
    pdf.text(lines.slice(0, 4), pageW / 2, y + qrMm + 12, { align: 'center' });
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
