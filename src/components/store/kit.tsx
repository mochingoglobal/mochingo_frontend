'use client';

/**
 * Small UI kit for the catalog screens (owner dashboard + admin store pages).
 * Brand black and warm oat, large touch targets (min 44px), usable one-handed on a phone.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Loader2, X, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const focusRing =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat';

export const inputCls =
    'h-11 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-[15px] text-mochingo-warm-oat placeholder:text-mochingo-warm-oat/35 transition-colors focus:border-mochingo-warm-oat/60 focus:outline-none disabled:opacity-50';
export const textareaCls = cn(inputCls, 'h-auto min-h-24 py-2.5 leading-relaxed');

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
    return (
        <label className={cn('block', className)}>
            <span className="mb-1.5 block text-[13px] font-semibold text-mochingo-warm-oat/80">{label}</span>
            {children}
            {error ? (
                <span className="mt-1.5 block text-xs text-red-400">{error}</span>
            ) : hint ? (
                <span className="mt-1.5 block text-xs text-mochingo-warm-oat/45">{hint}</span>
            ) : null}
        </label>
    );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'ghost' | 'danger' | 'quiet';
    busy?: boolean;
    size?: 'md' | 'sm';
};
export function Btn({ variant = 'primary', busy, size = 'md', className, children, disabled, ...rest }: BtnProps) {
    return (
        <button
            {...rest}
            disabled={disabled || busy}
            className={cn(
                'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                focusRing,
                size === 'md' ? 'h-11 px-5 text-sm' : 'h-9 px-4 text-[13px]',
                variant === 'primary' && 'bg-mochingo-warm-oat text-mochingo-rich-black hover:bg-white',
                variant === 'ghost' && 'border border-white/15 text-mochingo-warm-oat hover:border-mochingo-warm-oat/50 hover:bg-white/[0.05]',
                variant === 'quiet' && 'text-mochingo-warm-oat/70 hover:bg-white/[0.06] hover:text-mochingo-warm-oat',
                variant === 'danger' && 'border border-red-400/40 text-red-300 hover:bg-red-500/10',
                className
            )}
        >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {children}
        </button>
    );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn(
                'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40',
                focusRing,
                checked ? 'bg-mochingo-warm-oat' : 'bg-white/15'
            )}
        >
            <span
                className={cn(
                    'absolute top-1 h-5 w-5 rounded-full transition-all',
                    checked ? 'left-6 bg-mochingo-rich-black' : 'left-1 bg-mochingo-warm-oat/70'
                )}
            />
        </button>
    );
}

export function SwitchRow({ title, description, checked, onChange, disabled }: { title: string; description?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
    return (
        <div className="flex min-h-14 items-center justify-between gap-4 py-2">
            <div className="min-w-0">
                <p className="text-[15px] font-semibold text-mochingo-warm-oat">{title}</p>
                {description && <p className="mt-0.5 text-xs leading-relaxed text-mochingo-warm-oat/50">{description}</p>}
            </div>
            <Toggle checked={checked} onChange={onChange} label={title} disabled={disabled} />
        </div>
    );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
    return <section className={cn('rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5', className)}>{children}</section>;
}

export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'warn' | 'bad'; children: ReactNode; action?: ReactNode }) {
    return (
        <div
            role={tone === 'info' ? 'status' : 'alert'}
            className={cn(
                'flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm',
                tone === 'info' && 'border-white/12 bg-white/[0.04] text-mochingo-warm-oat/80',
                tone === 'warn' && 'border-amber-300/30 bg-amber-300/10 text-amber-100',
                tone === 'bad' && 'border-red-400/35 bg-red-500/10 text-red-200'
            )}
        >
            <p className="min-w-0 flex-1 leading-relaxed">{children}</p>
            {action}
        </div>
    );
}

export function UsageBar({ label, used, limit }: { label: string; used: number; limit: number }) {
    const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : used > 0 ? 100 : 0;
    const full = limit > 0 && used >= limit;
    return (
        <div>
            <div className="flex items-baseline justify-between text-[13px]">
                <span className="text-mochingo-warm-oat/70">{label}</span>
                <span className={cn('font-semibold tabular-nums', full ? 'text-amber-200' : 'text-mochingo-warm-oat')}>
                    {used} / {limit}
                </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit} aria-label={label}>
                <div className={cn('h-full rounded-full transition-all', full ? 'bg-amber-300' : 'bg-mochingo-warm-oat')} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
    return (
        <div className="rounded-2xl border border-dashed border-white/15 px-5 py-10 text-center">
            <p className="text-base font-semibold text-mochingo-warm-oat">{title}</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-mochingo-warm-oat/55">{body}</p>
            {action && <div className="mt-5 flex justify-center">{action}</div>}
        </div>
    );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
    return (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-mochingo-warm-oat/60" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {label}
        </div>
    );
}

/** Bottom sheet on phones, centred dialog from 640px. Closes on Escape and backdrop tap. */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    // Callers usually pass a new inline onClose every render. Keep it in a ref so the effect below
    // runs only when the sheet opens or closes; otherwise it would re-run on every keystroke and pull
    // focus out of the field being typed in.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    });
    useEffect(() => {
        if (!open) return;
        // Escape inside an open dropdown or calendar should close only that, not the whole sheet.
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (document.querySelector('[data-radix-popper-content-wrapper]')) return;
            // With a sheet opened from inside another (like the photo cropper), only the top one closes.
            const all = document.querySelectorAll('[data-sheet]');
            if (all.length && all[all.length - 1] !== ref.current) return;
            onCloseRef.current();
        };
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        ref.current?.focus();
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open]);
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} aria-hidden />
            <div
                ref={ref}
                tabIndex={-1}
                data-sheet
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-white/12 bg-[#0b0b0b] text-mochingo-warm-oat shadow-2xl outline-none sm:max-w-xl sm:rounded-3xl"
            >
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                    <h2 className="text-lg font-bold">{title}</h2>
                    <button onClick={onClose} aria-label="Close" className={cn('flex h-10 w-10 items-center justify-center rounded-full text-mochingo-warm-oat/70 hover:bg-white/10', focusRing)}>
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
                {footer && <div className="border-t border-white/10 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
            </div>
        </div>
    );
}

/** Short confirmation / error message that clears itself. */
export function useFlash() {
    const [flash, setFlash] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const show = useCallback((text: string, tone: 'ok' | 'bad' = 'ok') => {
        setFlash({ tone, text });
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setFlash(null), tone === 'bad' ? 6000 : 2800);
    }, []);
    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
    const node = flash ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-[90] flex justify-center px-4" role="status" aria-live="polite">
            <div className={cn('pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full px-5 py-3 text-sm font-semibold shadow-2xl', flash.tone === 'ok' ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'bg-red-500 text-white')}>
                {flash.tone === 'ok' ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                <span>{flash.text}</span>
            </div>
        </div>
    ) : null;
    return { show, node };
}

export function ConfirmButton({ label, confirmLabel, onConfirm, busy }: { label: string; confirmLabel: string; onConfirm: () => void; busy?: boolean }) {
    const [armed, setArmed] = useState(false);
    useEffect(() => {
        if (!armed) return;
        const t = setTimeout(() => setArmed(false), 4000);
        return () => clearTimeout(t);
    }, [armed]);
    return (
        <Btn variant="danger" size="sm" busy={busy} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
            {armed ? confirmLabel : label}
        </Btn>
    );
}
