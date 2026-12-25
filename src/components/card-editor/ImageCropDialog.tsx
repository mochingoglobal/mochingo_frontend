'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Minus, Plus, X } from 'lucide-react';

const MAX_SIDE = 1400;
const MAX_BYTES = 1_900_000; // the server accepts up to 2 MB

interface Pos { x: number; y: number }

/**
 * Lets the customer frame a photo before it is uploaded. The frame has the exact shape the template needs
 * (for example 3:4 for an Olive portrait), so what they see here is what appears on their card.
 * Drag to move, pinch or use the slider to zoom. No library: pointer events and a canvas.
 */
export default function ImageCropDialog({ file, aspect, title, hint, round = false, onCancel, onDone }: {
    file: File; aspect: number; title: string; hint?: string; round?: boolean; onCancel: () => void; onDone: (blob: Blob) => Promise<void> | void;
}) {
    const [url, setUrl] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        const reader = new FileReader();
        reader.onload = () => setUrl(String(reader.result));
        reader.onerror = () => setFailed(true);
        reader.readAsDataURL(file);
        return () => { reader.onload = null; reader.onerror = null; };
    }, [file]);
    const [size, setSize] = useState<{ w: number; h: number } | null>(null);
    const [zoom, setZoom] = useState(1);
    const [pos, setPos] = useState<Pos>({ x: 0, y: 0 });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const imgRef = useRef<HTMLImageElement>(null);
    const pointers = useRef(new Map<number, Pos>());
    const pinch = useRef<{ dist: number; zoom: number } | null>(null);

    // The frame: as wide as the screen allows (max 360), and never taller than ~55% of the screen.
    const frame = useMemo(() => {
        const vw = typeof window === 'undefined' ? 360 : window.innerWidth;
        const vh = typeof window === 'undefined' ? 700 : window.innerHeight;
        const maxW = Math.min(360, vw - 48);
        const maxH = Math.max(200, vh * 0.5);
        const h = Math.min(maxH, maxW / aspect);
        return { w: Math.round(h * aspect), h: Math.round(h) };
    }, [aspect]);

    const base = size ? Math.max(frame.w / size.w, frame.h / size.h) : 1;
    const scale = base * zoom;

    const clamp = useCallback((p: Pos, sc: number): Pos => {
        if (!size) return p;
        const hw = (size.w * sc) / 2, hh = (size.h * sc) / 2;
        return { x: Math.min(hw, Math.max(frame.w - hw, p.x)), y: Math.min(hh, Math.max(frame.h - hh, p.y)) };
    }, [size, frame]);

    const onLoad = () => {
        const img = imgRef.current;
        if (!img) return;
        setSize({ w: img.naturalWidth, h: img.naturalHeight });
        setPos({ x: frame.w / 2, y: frame.h / 2 });
    };

    const changeZoom = (next: number) => {
        const z = Math.min(4, Math.max(1, next));
        const sc = base * z;
        setZoom(z);
        setPos((p) => clamp(p, sc));
    };

    const down = (e: React.PointerEvent) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()];
            pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
        }
    };
    const move = (e: React.PointerEvent) => {
        const prev = pointers.current.get(e.pointerId);
        if (!prev) return;
        const cur = { x: e.clientX, y: e.clientY };
        pointers.current.set(e.pointerId, cur);
        if (pointers.current.size === 2 && pinch.current) {
            const [a, b] = [...pointers.current.values()];
            changeZoom(pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist));
        } else if (pointers.current.size === 1) {
            setPos((p) => clamp({ x: p.x + cur.x - prev.x, y: p.y + cur.y - prev.y }, scale));
        }
    };
    const up = (e: React.PointerEvent) => { pointers.current.delete(e.pointerId); pinch.current = null; };

    const done = async () => {
        const img = imgRef.current;
        if (!img || !size) return;
        setBusy(true);
        setError(null);
        try {
            const sw = frame.w / scale, sh = frame.h / scale;
            const sx = (size.w * scale / 2 - pos.x) / scale, sy = (size.h * scale / 2 - pos.y) / scale;
            let outW = aspect >= 1 ? MAX_SIDE : Math.round(MAX_SIDE * aspect);
            outW = Math.max(120, Math.min(outW, Math.round(sw)));
            const outH = Math.round(outW / aspect);
            const canvas = document.createElement('canvas');
            canvas.width = outW; canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Your browser could not prepare this photo.');
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
            let blob: Blob | null = null;
            for (const q of [0.86, 0.78, 0.68, 0.55]) {
                blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q));
                if (blob && blob.size <= MAX_BYTES) break;
            }
            if (!blob) throw new Error('Your browser could not prepare this photo.');
            await onDone(blob);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'We could not use this photo. Please try another.');
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[1200] bg-black/60 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
            <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-6 max-h-[100dvh] overflow-y-auto">
                <div className="flex items-start justify-between gap-3">
                    <div><h2 className="text-[18px] font-extrabold">{title}</h2><p className="text-[13px] text-[#6B6560] mt-0.5">{hint ?? 'Drag to move the photo. Pinch or use the slider to zoom.'}</p></div>
                    <button type="button" onClick={onCancel} aria-label="Cancel" className="w-9 h-9 rounded-full bg-[#F4F0EA] flex items-center justify-center shrink-0 cursor-pointer"><X size={16} /></button>
                </div>

                <div className="mt-4 flex justify-center">
                    <div className="relative overflow-hidden bg-[#1c1a18] touch-none select-none cursor-grab active:cursor-grabbing rounded-lg" style={{ width: frame.w, height: frame.h }}
                        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                        onWheel={(e) => changeZoom(zoom - e.deltaY * 0.002)}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                        <img ref={imgRef} src={url ?? undefined} alt="" draggable={false} onLoad={onLoad} onError={() => setFailed(true)}
                            className="absolute max-w-none pointer-events-none"
                            style={size ? { width: size.w * scale, height: size.h * scale, left: pos.x - (size.w * scale) / 2, top: pos.y - (size.h * scale) / 2 } : { opacity: 0 }} />
                        {!size && !failed && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin text-white" size={24} /></div>}
                        {round && <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at center, transparent 69%, rgba(0,0,0,.55) 70%)' }} />}
                        <div className="absolute inset-0 pointer-events-none border-2 border-white/90 rounded-lg" />
                        <div className="absolute inset-0 pointer-events-none opacity-40" style={{ backgroundImage: 'linear-gradient(to right, transparent 33%, #fff 33%, #fff calc(33% + 1px), transparent calc(33% + 1px), transparent 66%, #fff 66%, #fff calc(66% + 1px), transparent calc(66% + 1px)), linear-gradient(to bottom, transparent 33%, #fff 33%, #fff calc(33% + 1px), transparent calc(33% + 1px), transparent 66%, #fff 66%, #fff calc(66% + 1px), transparent calc(66% + 1px))' }} />
                    </div>
                </div>
                {failed && <p role="alert" className="text-[13px] text-red-600 mt-3 text-center">This file could not be read as a photo. Please choose another.</p>}

                <div className="mt-4 flex items-center gap-3">
                    <button type="button" onClick={() => changeZoom(zoom - 0.25)} aria-label="Zoom out" className="w-10 h-10 rounded-full border border-[#DDD6CC] flex items-center justify-center cursor-pointer"><Minus size={16} /></button>
                    <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => changeZoom(Number(e.target.value))} aria-label="Zoom" className="flex-1 accent-[#5B2FD0] h-10" />
                    <button type="button" onClick={() => changeZoom(zoom + 0.25)} aria-label="Zoom in" className="w-10 h-10 rounded-full border border-[#DDD6CC] flex items-center justify-center cursor-pointer"><Plus size={16} /></button>
                </div>
                {error && <p role="alert" className="text-[13px] text-red-600 mt-3">{error}</p>}
                <div className="flex gap-2.5 mt-4">
                    <button type="button" onClick={onCancel} disabled={busy} className="h-12 px-5 rounded-xl border border-[#DDD6CC] font-bold text-[14.5px] cursor-pointer disabled:opacity-50">Cancel</button>
                    <button type="button" onClick={() => void done()} disabled={!size || busy || failed} className="flex-1 h-12 rounded-xl bg-[#5B2FD0] text-white font-bold text-[15px] disabled:opacity-45 flex items-center justify-center gap-2 cursor-pointer">{busy && <Loader2 size={17} className="animate-spin" />}{busy ? 'Uploading…' : 'Use this photo'}</button>
                </div>
            </div>
        </div>
    );
}
