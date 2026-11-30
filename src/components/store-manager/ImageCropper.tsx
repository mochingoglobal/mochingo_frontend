'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Btn, Sheet } from '@/components/store/kit';
import { canvasToJpeg } from '@/lib/storeApi';

interface Props {
    file: File;
    /** Width divided by height of the saved photo, e.g. 1 for a square. */
    ratio: number;
    /** Pixel width of the saved photo (never larger than the part of the original you chose). */
    outputWidth: number;
    title?: string;
    onCancel: () => void;
    onDone: (blob: Blob) => Promise<void> | void;
}

const MAX_ZOOM = 4;

/**
 * Crops a photo to a fixed ratio. Drag to move, use the slider, the + and - buttons or the arrow keys to zoom
 * and move. The crop window can never show empty space, so every saved photo is the same shape.
 */
export default function ImageCropper({ file, ratio, outputWidth, title = 'Crop photo', onCancel, onDone }: Props) {
    const wrap = useRef<HTMLDivElement>(null);
    const view = useRef<HTMLDivElement>(null);
    const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
    const [url, setUrl] = useState('');
    const [error, setError] = useState('');
    const [viewW, setViewW] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [off, setOff] = useState({ x: 0, y: 0 });
    const [busy, setBusy] = useState(false);
    const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);

    const viewH = viewW / ratio;
    const base = bitmap ? Math.max(viewW / bitmap.width, viewH / bitmap.height) : 1; // scale at which the photo just covers the window
    const scale = base * zoom;

    // Load the chosen file.
    useEffect(() => {
        let alive = true;
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        createImageBitmap(file)
            .then((b) => alive && setBitmap(b))
            .catch(() => alive && setError('This image could not be opened. Choose another one.'));
        return () => {
            alive = false;
            URL.revokeObjectURL(objectUrl);
        };
    }, [file]);

    useEffect(() => () => bitmap?.close?.(), [bitmap]);

    // Size the crop window to the space available.
    useEffect(() => {
        const measure = () => wrap.current && setViewW(Math.min(wrap.current.clientWidth, 440));
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, []);

    const clamp = useCallback(
        (x: number, y: number, sc: number) => {
            if (!bitmap) return { x: 0, y: 0 };
            return { x: Math.min(0, Math.max(viewW - bitmap.width * sc, x)), y: Math.min(0, Math.max(viewH - bitmap.height * sc, y)) };
        },
        [bitmap, viewW, viewH]
    );

    // Start centred whenever the photo or window size changes.
    useEffect(() => {
        if (!bitmap || !viewW) return;
        const sc = Math.max(viewW / bitmap.width, viewH / bitmap.height);
        setZoom(1);
        setOff(clamp((viewW - bitmap.width * sc) / 2, (viewH - bitmap.height * sc) / 2, sc));
    }, [bitmap, viewW, viewH, clamp]);

    /** Zoom around the middle of the window. */
    const zoomTo = useCallback(
        (next: number) => {
            if (!bitmap) return;
            const z = Math.min(MAX_ZOOM, Math.max(1, next));
            const cx = (viewW / 2 - off.x) / scale;
            const cy = (viewH / 2 - off.y) / scale;
            const sc = base * z;
            setZoom(z);
            setOff(clamp(viewW / 2 - cx * sc, viewH / 2 - cy * sc, sc));
        },
        [bitmap, viewW, viewH, off, scale, base, clamp]
    );

    // Mouse wheel zoom (needs a non-passive listener so the page does not scroll too).
    useEffect(() => {
        const el = view.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [zoomTo, zoom]);

    const onPointerDown = (e: React.PointerEvent) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = { px: e.clientX, py: e.clientY, ox: off.x, oy: off.y };
    };
    const onPointerMove = (e: React.PointerEvent) => {
        const d = drag.current;
        if (!d) return;
        setOff(clamp(d.ox + e.clientX - d.px, d.oy + e.clientY - d.py, scale));
    };
    const onPointerUp = () => {
        drag.current = null;
    };
    const onKeyDown = (e: React.KeyboardEvent) => {
        const step = 12;
        const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
        if (moves[e.key]) {
            e.preventDefault();
            setOff((o) => clamp(o.x + moves[e.key][0], o.y + moves[e.key][1], scale));
        } else if (e.key === '+' || e.key === '=') zoomTo(zoom * 1.1);
        else if (e.key === '-') zoomTo(zoom / 1.1);
    };

    const save = async () => {
        if (!bitmap) return;
        setBusy(true);
        try {
            const sx = -off.x / scale;
            const sy = -off.y / scale;
            const sw = viewW / scale;
            const sh = viewH / scale;
            const outW = Math.max(200, Math.min(outputWidth, Math.round(sw)));
            const outH = Math.round(outW / ratio);
            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Your browser could not prepare this photo');
            ctx.fillStyle = '#ffffff'; // PNGs with see-through parts
            ctx.fillRect(0, 0, outW, outH);
            ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, outW, outH);
            await onDone(await canvasToJpeg(canvas));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save this photo. Try again.');
            setBusy(false);
        }
    };

    const ratioLabel = ratio === 1 ? 'square' : `${Math.round(ratio * 7)}:7`;

    return (
        <Sheet
            open
            onClose={() => !busy && onCancel()}
            title={title}
            footer={
                <div className="flex items-center justify-between gap-3">
                    <Btn variant="ghost" onClick={onCancel} disabled={busy}>
                        Cancel
                    </Btn>
                    <Btn onClick={save} busy={busy} disabled={!bitmap || Boolean(error && !bitmap)}>
                        Use this photo
                    </Btn>
                </div>
            }
        >
            <div ref={wrap} className="w-full">
                {error && !bitmap ? (
                    <p role="alert" className="py-10 text-center text-sm text-red-300">
                        {error}
                    </p>
                ) : (
                    <>
                        <div
                            ref={view}
                            tabIndex={0}
                            role="group"
                            aria-label={`Crop area. Drag to move the photo. Use the arrow keys to move and plus or minus to zoom.`}
                            onPointerDown={onPointerDown}
                            onPointerMove={onPointerMove}
                            onPointerUp={onPointerUp}
                            onPointerCancel={onPointerUp}
                            onKeyDown={onKeyDown}
                            className="relative mx-auto cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-black outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat active:cursor-grabbing"
                            style={{ width: viewW || '100%', height: viewW ? viewH : undefined, aspectRatio: viewW ? undefined : String(ratio) }}
                        >
                            {bitmap && url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={url} alt="" draggable={false} className="pointer-events-none absolute max-w-none" style={{ left: off.x, top: off.y, width: bitmap.width * scale, height: bitmap.height * scale }} />
                            )}
                            {!bitmap && <p className="absolute inset-0 flex items-center justify-center text-sm text-mochingo-warm-oat/60">Opening photo…</p>}
                            {/* rule-of-thirds guide */}
                            <div className="pointer-events-none absolute inset-0" aria-hidden>
                                <span className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
                                <span className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
                                <span className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
                                <span className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
                                <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/40" />
                            </div>
                        </div>

                        <div className="mx-auto mt-5 flex items-center gap-3" style={{ maxWidth: viewW || 440 }}>
                            <button type="button" aria-label="Zoom out" onClick={() => zoomTo(zoom / 1.15)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 hover:bg-white/10">
                                <Minus className="h-4 w-4" />
                            </button>
                            <input type="range" aria-label="Zoom" min={1} max={MAX_ZOOM} step={0.01} value={zoom} onChange={(e) => zoomTo(Number(e.target.value))} className="h-1.5 w-full cursor-pointer accent-[#F2EDE7]" />
                            <button type="button" aria-label="Zoom in" onClick={() => zoomTo(zoom * 1.15)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 hover:bg-white/10">
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                        <p className="mx-auto mt-3 text-center text-xs leading-relaxed text-mochingo-warm-oat/55">Drag the photo to choose what shows. Every photo is saved {ratioLabel}, so your store stays neat.</p>
                        {error && <p role="alert" className="mt-3 text-center text-sm text-red-300">{error}</p>}
                    </>
                )}
            </div>
        </Sheet>
    );
}
