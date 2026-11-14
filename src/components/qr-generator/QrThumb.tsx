'use client';

import { useEffect, useMemo, useRef } from 'react';
import { DEFAULT_DESIGN, renderQrCore, type QrDesign } from '@/lib/freeQr';

const SAMPLE = 'https://mochingo.com';

/**
 * A small real QR code drawn with the same engine the preview uses, so every style option shows
 * exactly what it will look like. White tile, so it reads well on the dark studio panel.
 */
export default function QrThumb({ design, size = 64 }: { design: Partial<QrDesign>; size?: number }) {
    const ref = useRef<HTMLCanvasElement>(null);
    // Re-draw only when the options actually change (the object identity changes on every render).
    const key = JSON.stringify(design);
    const parsed = useMemo(() => JSON.parse(key) as Partial<QrDesign>, [key]);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const px = size * 2;
        const d: QrDesign = {
            ...DEFAULT_DESIGN,
            foreground: '#000000',
            background: '#FFFFFF',
            margin: 1,
            errorLevel: 'L',
            size: px,
            ...parsed,
        };
        try {
            const out = renderQrCore(SAMPLE, d, null, px);
            canvas.width = out.width;
            canvas.height = out.height;
            canvas.getContext('2d')?.drawImage(out, 0, 0);
        } catch {
            /* sample is short and fixed, so this cannot happen in practice */
        }
    }, [parsed, size]);

    return <canvas ref={ref} aria-hidden style={{ width: size, height: size }} className="rounded-lg bg-white" />;
}
