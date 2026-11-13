/**
 * Decorative hero background — pure CSS + SVG, no images.
 * Layers (back to front): warm glows, a fading dot grid, and a faint QR-code fragment
 * (three finder patterns + scattered modules) that nods to what Mochingo makes.
 * It is aria-hidden and pointer-events-none, so it never affects content or accessibility.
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

export default function HeroBackground() {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            {/* Warm glows */}
            <div className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#EADFCF] opacity-80 blur-3xl sm:h-[560px] sm:w-[560px]" />
            <div className="absolute -bottom-40 -left-32 h-[380px] w-[380px] rounded-full bg-[#E6DBCB] opacity-60 blur-3xl" />

            {/* Dot grid, fading away from the top-left */}
            <div className="absolute inset-0 opacity-70 [background-image:radial-gradient(rgba(0,0,0,0.16)_1px,transparent_1.4px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_80%_70%_at_25%_35%,black,transparent_75%)] [-webkit-mask-image:radial-gradient(ellipse_80%_70%_at_25%_35%,black,transparent_75%)]" />

            {/* QR fragment: faint, anchored top-right and fading out toward the text. Fainter on phones. */}
            <svg
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                className="absolute -right-[22%] -top-[4%] h-auto w-[100%] max-w-[820px] text-mochingo-rich-black opacity-[0.08] sm:-right-[12%] sm:w-[70%] sm:opacity-[0.1] lg:-right-[6%] lg:top-[0%] lg:w-[56%] lg:opacity-[0.13]"
                style={{
                    maskImage: 'linear-gradient(to bottom left, black 30%, transparent 90%)',
                    WebkitMaskImage: 'linear-gradient(to bottom left, black 30%, transparent 90%)',
                }}
                fill="currentColor"
            >
                {FINDERS.map(([fx, fy]) => (
                    <g key={`${fx}-${fy}`}>
                        {/* 7x7 finder: a 1-module ring plus a 3x3 centre, inside its 9x9 zone */}
                        <rect x={fx + 1.5} y={fy + 1.5} width="6" height="6" rx="0.9" fill="none" stroke="currentColor" strokeWidth="1" />
                        <rect x={fx + 3} y={fy + 3} width="3" height="3" rx="0.6" />
                    </g>
                ))}
                {MODULES.map((m) => (
                    <rect
                        key={`${m.x}-${m.y}`}
                        x={m.x + 0.1}
                        y={m.y + 0.1}
                        width="0.8"
                        height="0.8"
                        rx="0.22"
                        opacity={m.o}
                    />
                ))}
            </svg>

            {/* Hairline at the bottom edge */}
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-mochingo-oat-line to-transparent" />
        </div>
    );
}
