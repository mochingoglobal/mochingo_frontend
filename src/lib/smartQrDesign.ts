/** Smart QR: saved designs and the printable PDF (each QR with its name and code printed underneath). */
import { DEFAULT_DESIGN, renderDesign, triggerDownload, type QrDesign } from '@/lib/freeQr';
import type { SmartQr } from '@/lib/smartQrApi';

/** Saved settings on top of the defaults, ignoring anything of an unexpected type. */
export const restoreDesign = (saved: Record<string, unknown> | null): QrDesign => {
    const result = { ...DEFAULT_DESIGN } as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries(saved ?? {})) {
        if (key in result && typeof value === typeof result[key]) result[key] = value;
    }
    return result as unknown as QrDesign;
};

/** The short code printed under a QR, so a printed sticker can be matched to its record: 00B7-D14F-966E. */
export const printedCode = (token: string): string => (token.toUpperCase().match(/.{1,4}/g) ?? [token]).join('-');

const onWhite = (canvas: HTMLCanvasElement): string => {
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out.toDataURL('image/jpeg', 0.92);
};

export type PerPage = 1 | 4 | 6 | 12 | 20;

interface Layout {
    cols: number;
    rows: number;
    /** Largest QR (mm) and text sizes (pt) for this layout. */
    maxQr: number;
    name: number;
    code: number;
    /** Whether to draw dashed cut guides around each cell. */
    guides: boolean;
}

/** What the person can choose. Sizes are for A4 portrait. */
export const PDF_LAYOUTS: Record<PerPage, Layout & { title: string; hint: string }> = {
    1: { cols: 1, rows: 1, maxQr: 130, name: 24, code: 18, guides: false, title: 'One per page', hint: 'Large QR, one on every page' },
    4: { cols: 2, rows: 2, maxQr: 80, name: 15, code: 13, guides: true, title: '4 per page', hint: 'Medium, 2 across and 2 down' },
    6: { cols: 2, rows: 3, maxQr: 62, name: 12, code: 11.5, guides: true, title: '6 per page', hint: '2 across and 3 down' },
    12: { cols: 3, rows: 4, maxQr: 46, name: 10, code: 10.5, guides: true, title: '12 per page', hint: 'Small stickers, 3 across' },
    20: { cols: 4, rows: 5, maxQr: 34, name: 8, code: 8.5, guides: true, title: '20 per page', hint: 'Smallest, 4 across' },
};

export const PDF_PER_PAGE_OPTIONS = [1, 4, 6, 12, 20] as const satisfies readonly PerPage[];

const MARGIN = 12;
const MM_PER_PT = 0.3528;

export const pdfPageCount = (codes: number, perPage: PerPage) => Math.max(1, Math.ceil(codes / perPage));

/**
 * Builds an A4 PDF with `perPage` codes per page. Under every QR: its name and its short code.
 * Uses each code's saved colours and shapes (the logo is not included). `onProgress` receives how many codes are
 * done; the page is allowed to repaint between codes.
 */
export const buildBulkPdf = async (
    codes: SmartQr[],
    options: { perPage?: PerPage; onProgress?: (done: number) => void } = {}
): Promise<Blob> => {
    const perPage = options.perPage ?? 12;
    const layout = PDF_LAYOUTS[perPage];
    const { default: jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const cellW = (pageW - MARGIN * 2) / layout.cols;
    const cellH = (pageH - MARGIN * 2 - 6) / layout.rows;
    const pages = pdfPageCount(codes.length, perPage);
    const textH = (layout.name + layout.code) * MM_PER_PT * 1.35 + 4;
    const qr = Math.min(layout.maxQr, cellW - 10, cellH - textH - 10);

    for (let i = 0; i < codes.length; i++) {
        const slot = i % perPage;
        if (i > 0 && slot === 0) pdf.addPage();
        const x = MARGIN + (slot % layout.cols) * cellW;
        const y = MARGIN + Math.floor(slot / layout.cols) * cellH;
        const code = codes[i];

        if (layout.guides) {
            pdf.setDrawColor(200, 200, 200);
            pdf.setLineDashPattern([1.2, 1.2], 0);
            pdf.rect(x + 1, y + 1, cellW - 2, cellH - 2);
            pdf.setLineDashPattern([], 0);
        }

        // The QR and its two lines of text are centred as one block inside the cell.
        const top = y + (cellH - (qr + textH)) / 2;
        const art = renderDesign(code.scan_url, { ...restoreDesign(code.design), size: perPage <= 4 ? 900 : 512 }, null);
        pdf.addImage(onWhite(art), 'JPEG', x + (cellW - qr) / 2, top, qr, qr * (art.height / art.width), undefined, 'FAST');

        const nameY = top + qr + 2 + layout.name * MM_PER_PT;
        pdf.setTextColor(20, 20, 20);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(layout.name);
        const name = (pdf.splitTextToSize(code.label, cellW - 8) as string[])[0] ?? '';
        pdf.text(name, x + cellW / 2, nameY, { align: 'center' });
        pdf.setFont('courier', 'bold');
        pdf.setFontSize(layout.code);
        pdf.text(printedCode(code.token), x + cellW / 2, nameY + layout.code * MM_PER_PT * 1.3 + 1, { align: 'center' });

        if (i % 4 === 3) {
            options.onProgress?.(i + 1);
            await new Promise((resolve) => setTimeout(resolve));
        }
    }

    for (let p = 1; p <= pages; p++) {
        pdf.setPage(p);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(130, 130, 130);
        pdf.text(`Mochingo Smart QR  |  page ${p} of ${pages}`, pageW / 2, pageH - 7, { align: 'center' });
    }
    options.onProgress?.(codes.length);
    return pdf.output('blob');
};

export const downloadBulkPdf = async (codes: SmartQr[], perPage: PerPage, onProgress?: (done: number) => void) => {
    triggerDownload(await buildBulkPdf(codes, { perPage, onProgress }), 'mochingo-smart-qr-codes.pdf');
};
