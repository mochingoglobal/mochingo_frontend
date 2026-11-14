'use client';

import { Link2, Zap } from 'lucide-react';

export type QrKind = 'link' | 'smart';

/**
 * Link QR (available) / Smart QR (coming soon). Link QR is the default; Smart QR only shows a preview of
 * what is coming and does not generate anything yet.
 */
export default function QrTypeTabs({ value, onChange }: { value: QrKind; onChange: (v: QrKind) => void }) {
    const base =
        'flex min-h-[64px] items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black sm:min-h-[76px] sm:px-5';
    return (
        <div role="tablist" aria-label="QR type" className="grid grid-cols-2 gap-2 sm:max-w-3xl sm:gap-3">
            <button
                id="qr-kind-link"
                role="tab"
                aria-selected={value === 'link'}
                aria-controls="qr-kind-panel"
                onClick={() => onChange('link')}
                className={`${base} ${
                    value === 'link'
                        ? 'border-mochingo-rich-black bg-mochingo-rich-black text-mochingo-warm-oat'
                        : 'border-mochingo-rich-black/15 hover:border-mochingo-rich-black'
                }`}
            >
                <Link2 size={22} aria-hidden className="shrink-0" />
                <span className="min-w-0">
                    <span className="block text-base font-black leading-tight sm:text-lg">Link QR</span>
                    <span className={`mt-0.5 hidden text-sm leading-snug sm:block ${value === 'link' ? 'text-mochingo-warm-oat/70' : 'text-mochingo-rich-black/60'}`}>
                        Create a QR for a fixed link
                    </span>
                </span>
            </button>

            <button
                id="qr-kind-smart"
                role="tab"
                aria-selected={value === 'smart'}
                aria-controls="qr-kind-panel"
                onClick={() => onChange('smart')}
                className={`${base} ${
                    value === 'smart'
                        ? 'border-mochingo-rich-black bg-mochingo-rich-black text-mochingo-warm-oat'
                        : 'border-mochingo-rich-black/15 hover:border-mochingo-rich-black'
                }`}
            >
                <Zap size={22} aria-hidden className="shrink-0" />
                <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-base font-black leading-tight sm:text-lg">Smart QR</span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${value === 'smart' ? 'bg-mochingo-warm-oat/20' : 'bg-black/[0.07]'}`}>
                            Coming soon
                        </span>
                    </span>
                    <span className={`mt-0.5 hidden text-sm leading-snug sm:block ${value === 'smart' ? 'text-mochingo-warm-oat/70' : 'text-mochingo-rich-black/60'}`}>
                        Update your link anytime, track scans and more
                    </span>
                </span>
            </button>
        </div>
    );
}
