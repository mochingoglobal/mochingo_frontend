'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * A dialog drawn on document.body, above everything else (sticky headers, sidebars, other stacking contexts),
 * with the page behind it locked from scrolling. Close with the backdrop, the X button or Escape.
 */
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const frame = requestAnimationFrame(() => setMounted(true));
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => {
            cancelAnimationFrame(frame);
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose]);
    if (!mounted) return null;
    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4" onClick={onClose} role="presentation">
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onClick={(e) => e.stopPropagation()}
                className="relative bg-white text-[#111111] w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl"
            >
                <div className="flex items-start justify-between gap-4 mb-4">
                    <h2 className="text-lg font-black tracking-tight">{title}</h2>
                    <button onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 shrink-0">✕</button>
                </div>
                {children}
            </div>
        </div>,
        document.body
    );
}
