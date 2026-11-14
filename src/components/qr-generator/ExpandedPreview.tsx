'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Full-size view of the QR artwork. Esc or a tap outside closes it. */
export default function ExpandedPreview({ src, alt, onClose }: { src: string | null; alt: string; onClose: () => void }) {
    const closeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div role="dialog" aria-modal="true" aria-label="Expanded QR preview" className="relative max-h-full w-full max-w-[640px] rounded-3xl bg-mochingo-warm-oat p-4 text-mochingo-rich-black sm:p-6">
                <button
                    ref={closeRef}
                    type="button"
                    onClick={onClose}
                    aria-label="Close preview"
                    className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-mochingo-rich-black text-mochingo-warm-oat transition-colors hover:bg-mochingo-rich-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black"
                >
                    <X size={20} />
                </button>
                {src && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={alt} className="mx-auto max-h-[78vh] w-auto max-w-full rounded-xl object-contain" />
                )}
            </div>
        </div>
    );
}
