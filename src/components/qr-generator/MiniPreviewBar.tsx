'use client';

import { useEffect, useRef } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import type { Reliability } from '@/lib/freeQr';

export const MINI_BAR_HEIGHT = 76;

const LEVEL_COPY: Record<Reliability['level'], string> = {
    excellent: 'Excellent',
    good: 'Good',
    check: 'Needs attention',
};

/**
 * Phones and tablets only: a slim live preview pinned under the site header while the full preview card is
 * scrolled out of view, so people can restyle the code and keep watching it change.
 * Tap the thumbnail to see it large; "Download" jumps to the download options.
 */
export default function MiniPreviewBar({
    art, level, onExpand, onDownload,
}: {
    art: HTMLCanvasElement;
    level: Reliability['level'];
    onExpand: () => void;
    onDownload: () => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const target = canvasRef.current;
        if (!target) return;
        target.width = art.width;
        target.height = art.height;
        target.getContext('2d')?.drawImage(art, 0, 0);
    }, [art]);

    return (
        <div
            role="region"
            aria-label="Live QR preview"
            className="fixed inset-x-0 top-16 z-30 border-b border-white/10 bg-mochingo-rich-black/95 backdrop-blur-md md:top-20 lg:hidden"
        >
            <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 sm:px-8" style={{ height: MINI_BAR_HEIGHT }}>
                <button
                    type="button"
                    onClick={onExpand}
                    aria-label="Show the QR code larger"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-mochingo-warm-oat p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat"
                >
                    <canvas ref={canvasRef} aria-hidden className="h-full w-full object-contain" />
                </button>
                <div className="min-w-0 flex-1 text-mochingo-warm-oat">
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden /> Live preview
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-mochingo-warm-oat/60">
                        <ShieldCheck size={12} aria-hidden className={level === 'check' ? 'text-amber-300' : ''} />
                        Scan check: {LEVEL_COPY[level]}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onDownload}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-mochingo-warm-oat px-4 text-sm font-bold text-mochingo-rich-black transition-colors hover:bg-mochingo-warm-oat/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat"
                >
                    <Download size={16} aria-hidden /> Download
                </button>
            </div>
        </div>
    );
}
