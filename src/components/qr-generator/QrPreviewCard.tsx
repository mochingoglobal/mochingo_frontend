'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Maximize2, QrCode, RotateCcw, ShieldCheck } from 'lucide-react';
import type { Reliability } from '@/lib/freeQr';
import ExpandedPreview from './ExpandedPreview';

const LEVEL_COPY: Record<Reliability['level'], string> = {
    excellent: 'Excellent',
    good: 'Good',
    check: 'Needs attention',
};

interface Props {
    /** The finished artwork (QR + frame + effects), or null before the first Generate. */
    art: HTMLCanvasElement | null;
    error: string | null;
    /** The exact string the QR contains. */
    encoded: string | null;
    generating: boolean;
    reliability: Reliability;
    onResetDesign: () => void;
    /** Words before the encoded link under the code. */
    encodedLabel?: string;
}

// Viewfinder corner marks around the stage: the one signature detail of this card.
const corner = 'pointer-events-none absolute h-6 w-6 border-mochingo-rich-black/55';

const ghostButton =
    'inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-sm font-semibold text-mochingo-warm-oat/65 transition-colors hover:bg-white/10 hover:text-mochingo-warm-oat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat';

export default function QrPreviewCard({ art, error, encoded, generating, reliability, onResetDesign, encodedLabel = 'Opens:' }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [expanded, setExpanded] = useState(false);

    // Paint the artwork onto the visible canvas.
    useEffect(() => {
        const target = canvasRef.current;
        if (!target) return;
        if (art) {
            target.width = art.width;
            target.height = art.height;
            target.getContext('2d')?.drawImage(art, 0, 0);
        } else {
            target.getContext('2d')?.clearRect(0, 0, target.width, target.height);
        }
    }, [art]);

    // Expanded view: an image of the same artwork, shown larger.
    const expandedSrc = useMemo(() => (expanded && art ? art.toDataURL('image/png') : null), [expanded, art]);

    const showArt = !!art && !error;

    return (
        <section
            id="step-preview"
            aria-labelledby="preview-title"
            className="scroll-mt-24 rounded-[28px] border border-white/10 bg-mochingo-rich-black p-4 text-mochingo-warm-oat sm:p-5"
        >
            <div className="mb-4 flex items-center justify-between gap-2">
                <h2 id="preview-title" className="text-lg font-black tracking-tight">QR preview</h2>
                {showArt && (
                    <div className="flex items-center gap-1">
                        <span className="mr-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden /> Live
                        </span>
                        <button
                            type="button"
                            onClick={() => setExpanded(true)}
                            aria-label="Expand preview"
                            title="Expand preview"
                            className="flex h-11 w-11 items-center justify-center rounded-full text-mochingo-warm-oat/70 transition-colors hover:bg-white/10 hover:text-mochingo-warm-oat focus-visible:outline focus-visible:outline-2 focus-visible:outline-mochingo-warm-oat"
                        >
                            <Maximize2 size={18} aria-hidden />
                        </button>
                    </div>
                )}
            </div>

            {/* The "paper" stage: off-white, so the code is always shown on a light surface. */}
            <div className="relative mx-auto w-full max-w-[380px] rounded-3xl bg-mochingo-warm-oat p-6 text-mochingo-rich-black sm:p-7">
                <span aria-hidden className={`${corner} left-3 top-3 rounded-tl-lg border-l-2 border-t-2`} />
                <span aria-hidden className={`${corner} right-3 top-3 rounded-tr-lg border-r-2 border-t-2`} />
                <span aria-hidden className={`${corner} bottom-3 left-3 rounded-bl-lg border-b-2 border-l-2`} />
                <span aria-hidden className={`${corner} bottom-3 right-3 rounded-br-lg border-b-2 border-r-2`} />

                <div className="relative flex min-h-[220px] items-center justify-center">
                    <canvas
                        ref={canvasRef}
                        role="img"
                        aria-label={encoded ? `QR code for ${encoded}` : undefined}
                        className={`h-auto max-h-[min(400px,40vh)] w-full object-contain transition-opacity duration-300 ${showArt ? 'opacity-100' : 'absolute opacity-0'}`}
                    />
                    {!showArt && (
                        <div className="flex flex-col items-center gap-3 px-2 py-6 text-center">
                            {error ? (
                                <>
                                    <AlertCircle className="h-8 w-8 text-red-600" aria-hidden />
                                    <p role="alert" className="text-sm font-medium text-red-700">{error}</p>
                                </>
                            ) : (
                                <>
                                    <QrCode className="h-12 w-12 text-mochingo-rich-black/25" aria-hidden />
                                    <p className="text-sm font-bold">{generating ? 'Creating your QR code…' : 'Your QR code will appear here'}</p>
                                    {!generating && <p className="max-w-[24ch] text-xs leading-relaxed text-mochingo-rich-black/55">Add your link and press “Generate QR”.</p>}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {encoded && showArt && (
                <p className="mt-3 break-all text-center text-xs text-mochingo-warm-oat/55">
                    <span className="font-semibold text-mochingo-warm-oat/80">{encodedLabel}</span> {encoded}
                </p>
            )}

            {showArt && (
                <div className="mt-4 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3">
                    <p className="flex items-center gap-2 text-sm font-bold">
                        <ShieldCheck size={16} aria-hidden className={reliability.level === 'check' ? 'text-amber-300' : ''} />
                        Scan check: {LEVEL_COPY[reliability.level]}
                    </p>
                    {reliability.notes.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-mochingo-warm-oat/65">
                            {reliability.notes.map((n) => <li key={n}>{n}</li>)}
                        </ul>
                    ) : (
                        <p className="mt-1 text-xs leading-relaxed text-mochingo-warm-oat/60">
                            Strong contrast and spacing. Still, scan it with your phone before you print.
                        </p>
                    )}
                </div>
            )}

            {showArt && (
                <button type="button" onClick={onResetDesign} className={`mt-3 ${ghostButton}`}>
                    <RotateCcw size={14} aria-hidden /> Reset design
                </button>
            )}

            {expanded && (
                <ExpandedPreview src={expandedSrc} alt={`Large QR code for ${encoded ?? 'your link'}`} onClose={() => setExpanded(false)} />
            )}
        </section>
    );
}
