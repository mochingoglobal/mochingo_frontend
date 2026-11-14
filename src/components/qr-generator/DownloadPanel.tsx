'use client';

import { AlertCircle, Check, Download, FileImage, FileText, Loader2 } from 'lucide-react';
import type { ExportFormat } from '@/lib/freeQr';

const FORMATS: { value: ExportFormat; label: string; sub: string; icon: React.ReactNode }[] = [
    { value: 'png', label: 'PNG', sub: 'Best quality', icon: <FileImage size={18} /> },
    { value: 'jpeg', label: 'JPEG', sub: 'Smaller file', icon: <FileImage size={18} /> },
    { value: 'pdf', label: 'PDF', sub: 'Ready to print', icon: <FileText size={18} /> },
];

interface Props {
    disabled: boolean;
    downloading: ExportFormat | null;
    onDownload: (format: ExportFormat) => void;
    message: { kind: 'ok' | 'error'; text: string } | null;
    sizePx: number;
}

export default function DownloadPanel({ disabled, downloading, onDownload, message, sizePx }: Props) {
    return (
        <section id="step-download" aria-labelledby="download-title" className="scroll-mt-40 rounded-[28px] border border-mochingo-rich-black/15 bg-white/40 p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mochingo-rich-black text-sm font-black text-mochingo-warm-oat" aria-hidden>3</span>
                <div>
                    <h2 id="download-title" className="text-lg font-black tracking-tight">Download</h2>
                    <p className="text-xs text-mochingo-rich-black/55">
                        {disabled ? 'Generate your QR code first.' : `Saved at about ${sizePx} px wide. Your design is kept.`}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
                {FORMATS.map((f) => (
                    <button
                        key={f.value}
                        type="button"
                        disabled={disabled || downloading !== null}
                        onClick={() => onDownload(f.value)}
                        className="flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl bg-mochingo-rich-black px-2 py-3 text-mochingo-warm-oat transition-colors hover:bg-mochingo-rich-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black disabled:cursor-not-allowed disabled:opacity-35"
                    >
                        {downloading === f.value ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Download size={18} aria-hidden />}
                        <span className="text-sm font-black leading-none">{f.label}</span>
                        <span className="text-[11px] leading-none text-mochingo-warm-oat/65">{f.sub}</span>
                    </button>
                ))}
            </div>

            <div aria-live="polite" className="min-h-6">
                {message && (
                    <p className={`mt-3 flex items-start gap-2 text-sm font-medium ${message.kind === 'ok' ? 'text-emerald-700' : 'text-red-600'}`}>
                        {message.kind === 'ok' ? <Check size={16} className="mt-0.5 shrink-0" aria-hidden /> : <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />}
                        {message.text}
                    </p>
                )}
            </div>
        </section>
    );
}
