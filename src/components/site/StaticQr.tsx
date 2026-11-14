import QRCode from 'qrcode';

/**
 * A real QR code drawn as inline SVG, generated on the server (no client JS, no image file).
 *  - 'solid': dark modules, meant to sit on a light surface — scannable.
 *  - 'ghost': outlines only, for "coming soon" — a visual echo, not meant to scan.
 */

export function buildQrMatrix(text: string): { size: number; cells: [number, number][] } {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const cells: [number, number][] = [];
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (qr.modules.get(row, col)) cells.push([col, row]);
        }
    }
    return { size, cells };
}

export default function StaticQr({
    matrix,
    variant,
    label,
    className = '',
}: {
    matrix: { size: number; cells: [number, number][] };
    variant: 'solid' | 'ghost';
    /** Accessible name; omit for purely decorative use. */
    label?: string;
    className?: string;
}) {
    const quiet = 2;
    const full = matrix.size + quiet * 2;
    return (
        <svg
            viewBox={`${-quiet} ${-quiet} ${full} ${full}`}
            className={className}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            shapeRendering={variant === 'solid' ? 'crispEdges' : 'geometricPrecision'}
        >
            {matrix.cells.map(([x, y]) =>
                variant === 'solid' ? (
                    <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
                ) : (
                    <rect
                        key={`${x}-${y}`}
                        x={x + 0.12}
                        y={y + 0.12}
                        width="0.76"
                        height="0.76"
                        rx="0.2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.08"
                    />
                ),
            )}
        </svg>
    );
}
