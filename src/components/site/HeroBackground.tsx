import type { CSSProperties } from 'react';

/**
 * Decorative backgrounds for the public marketing pages — pure CSS + SVG, no images.
 * Everything is aria-hidden and pointer-events-none, so it never affects content or accessibility.
 *
 * HeroBackground (homepage): graph-paper grid, NFC-style signal arcs, paper grain, and a large faint
 *   QR-code fragment that fills in column by column as a thin scan line sweeps across it once.
 * PageBackdrop (inner pages): the same grid and a static QR fragment, no motion.
 */

const SIZE = 25;
/** Top-left corners of the three 9x9 finder zones (7x7 finder + 1 module gap on each side). */
const FINDERS: [number, number][] = [
    [0, 0],
    [SIZE - 9, 0],
    [0, SIZE - 9],
];

// Tiny deterministic pseudo-random so the pattern is stable between renders.
const rand = (i: number) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

const inFinderZone = (x: number, y: number) =>
    FINDERS.some(([fx, fy]) => x >= fx && x < fx + 9 && y >= fy && y < fy + 9);

type Mod = { x: number; y: number; o: number };

const MODULES: Mod[] = (() => {
    const out: Mod[] = [];
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            if (inFinderZone(x, y)) continue;
            const r = rand(y * SIZE + x + 1);
            if (r < 0.5) continue;
            out.push({ x, y, o: 0.45 + r * 0.55 });
        }
    }
    return out;
})();

const GRAIN =
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const GRID_LINES =
    '[background-image:linear-gradient(to_right,rgba(0,0,0,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.06)_1px,transparent_1px)] [background-size:64px_64px]';

function QrFragment({ animate, svgClassName }: { animate: boolean; svgClassName: string }) {
    return (
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={svgClassName} fill="currentColor">
            {FINDERS.map(([fx, fy]) => (
                <g key={`${fx}-${fy}`}>
                    {/* 7x7 finder: a 1-module ring plus a 3x3 centre, inside its 9x9 zone */}
                    <rect x={fx + 1.5} y={fy + 1.5} width="6" height="6" rx="0.9" fill="none" stroke="currentColor" strokeWidth="1" />
                    <rect x={fx + 3} y={fy + 3} width="3" height="3" rx="0.6" />
                </g>
            ))}
            {MODULES.map((m) =>
                animate ? (
                    <rect
                        key={`${m.x}-${m.y}`}
                        className="mg-module"
                        x={m.x + 0.1}
                        y={m.y + 0.1}
                        width="0.8"
                        height="0.8"
                        rx="0.22"
                        // Delay follows the column so modules appear in step with the scan line.
                        style={{ '--o': m.o, animationDelay: `${(0.3 + (m.x / SIZE) * 1.6).toFixed(2)}s` } as CSSProperties}
                    />
                ) : (
                    <rect key={`${m.x}-${m.y}`} x={m.x + 0.1} y={m.y + 0.1} width="0.8" height="0.8" rx="0.22" opacity={Math.round(m.o * 1000) / 1000} />
                ),
            )}
        </svg>
    );
}

export default function HeroBackground() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            {/* Warm glows */}
            <div className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#EADFCF] opacity-80 blur-3xl sm:h-[560px] sm:w-[560px]" />
            <div className="absolute -bottom-40 -left-32 h-[380px] w-[380px] rounded-full bg-[#E6DBCB] opacity-60 blur-3xl" />

            {/* Graph-paper grid, fading away from the top-left */}
            <div
                className={`absolute inset-0 ${GRID_LINES} [mask-image:radial-gradient(ellipse_85%_75%_at_30%_30%,black,transparent_78%)] [-webkit-mask-image:radial-gradient(ellipse_85%_75%_at_30%_30%,black,transparent_78%)]`}
            />

            {/* NFC-style signal arcs rising from the bottom-left corner */}
            <svg
                viewBox="0 0 600 600"
                className="absolute -bottom-6 -left-6 h-auto w-[78%] max-w-[560px] text-mochingo-rich-black sm:w-[46%]"
                fill="none"
                stroke="currentColor"
            >
                {[130, 210, 290, 370, 450, 530].map((r, i) => (
                    <circle key={r} cx="0" cy="600" r={r} strokeWidth="1.2" opacity={0.16 - i * 0.02} />
                ))}
            </svg>

            {/* QR fragment + the one-time scan line. Fainter on phones so the headline stays crisp. */}
            <div
                className="absolute -right-[22%] -top-[4%] aspect-square w-[100%] max-w-[820px] sm:-right-[12%] sm:w-[70%] lg:-right-[6%] lg:top-[0%] lg:w-[56%]"
                style={{
                    maskImage: 'linear-gradient(to bottom left, black 30%, transparent 90%)',
                    WebkitMaskImage: 'linear-gradient(to bottom left, black 30%, transparent 90%)',
                }}
            >
                <QrFragment
                    animate
                    svgClassName="h-full w-full text-mochingo-rich-black opacity-[0.1] sm:opacity-[0.12] lg:opacity-[0.15]"
                />
                <span className="mg-sweep absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-mochingo-rich-black/60 to-transparent shadow-[0_0_28px_8px_rgba(0,0,0,0.12)]" />
            </div>

            {/* Paper grain */}
            <div className="absolute inset-0 opacity-[0.05] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />

            {/* Hairline at the bottom edge */}
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-mochingo-oat-line to-transparent" />
        </div>
    );
}

/** Quieter version for inner pages (e.g. the QR generator): grid + static QR fragment, no motion. */
export function PageBackdrop() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] overflow-hidden">
            <div
                className={`absolute inset-0 ${GRID_LINES} [mask-image:linear-gradient(to_bottom,black,transparent_85%)] [-webkit-mask-image:linear-gradient(to_bottom,black,transparent_85%)]`}
            />
            <div
                className="absolute -right-[30%] -top-[10%] aspect-square w-[110%] max-w-[620px] sm:-right-[8%] sm:w-[46%]"
                style={{
                    maskImage: 'linear-gradient(to bottom left, black 20%, transparent 80%)',
                    WebkitMaskImage: 'linear-gradient(to bottom left, black 20%, transparent 80%)',
                }}
            >
                <QrFragment animate={false} svgClassName="h-full w-full text-mochingo-rich-black opacity-[0.08]" />
            </div>
            <div className="absolute inset-0 opacity-[0.04] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
        </div>
    );
}
