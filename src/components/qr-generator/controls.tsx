'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { normalizeHex } from '@/lib/freeQr';

// Shared controls for the QR Design Studio. The studio is a black panel, so these are styled for black
// surfaces: off-white text, hairline borders, and an off-white outline for the selected state.

export const studioFocus =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat';

// ─── Option groups ───────────────────────────────────────────────────────────

export function OptionGroup({
    label, hint, children, className = 'grid-cols-2 sm:grid-cols-4',
}: {
    label: string;
    hint?: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <fieldset>
            <legend className="text-sm font-bold">{label}</legend>
            {hint && <p className="mt-1 text-xs leading-relaxed text-mochingo-warm-oat/55">{hint}</p>}
            <div role="radiogroup" aria-label={label} className={`mt-3 grid gap-2.5 ${className}`}>
                {children}
            </div>
        </fieldset>
    );
}

export function OptionButton({
    selected, onClick, label, sub, children, disabled = false,
}: {
    selected: boolean;
    onClick: () => void;
    label: string;
    sub?: string;
    children?: React.ReactNode;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={onClick}
            className={`flex min-h-[44px] flex-col items-center gap-2 rounded-2xl border p-2.5 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${studioFocus} ${
                selected
                    ? 'border-mochingo-warm-oat bg-white/10 shadow-[inset_0_0_0_1px_rgba(242,237,231,0.9)]'
                    : 'border-white/12 bg-white/[0.04] hover:border-mochingo-warm-oat/50'
            }`}
        >
            {children}
            <span className="block text-[13px] font-semibold leading-tight">{label}</span>
            {sub && <span className="-mt-1 block text-[11px] leading-tight text-mochingo-warm-oat/50">{sub}</span>}
        </button>
    );
}

// ─── Slider ──────────────────────────────────────────────────────────────────

export function RangeField({
    id, label, hint, value, min, max, step = 1, format, onChange, disabled = false,
}: {
    id: string;
    label: string;
    hint?: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    format: (v: number) => string;
    onChange: (v: number) => void;
    disabled?: boolean;
}) {
    return (
        <div className={disabled ? 'opacity-45' : ''}>
            <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-sm font-bold">{label}</label>
                <span className="text-sm font-semibold tabular-nums text-mochingo-warm-oat/80">{format(value)}</span>
            </div>
            {hint && <p className="mt-1 text-xs leading-relaxed text-mochingo-warm-oat/55">{hint}</p>}
            <input
                id={id}
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(Number(e.target.value))}
                className={`mt-3 h-8 w-full cursor-pointer accent-[#F2EDE7] disabled:cursor-not-allowed ${studioFocus}`}
            />
        </div>
    );
}

// ─── Colour ──────────────────────────────────────────────────────────────────

export function HexField({
    id, label, hint, value, onChange,
}: {
    id: string;
    label: string;
    hint?: string;
    value: string;
    onChange: (hex: string) => void;
}) {
    // `draft` is what the person is typing; null means "show the committed value".
    const [draft, setDraft] = useState<string | null>(null);
    const text = draft ?? value;
    const valid = normalizeHex(text) !== null;
    return (
        <div>
            <label htmlFor={id} className="text-sm font-bold">{label}</label>
            {hint && <p className="mt-1 text-xs text-mochingo-warm-oat/55">{hint}</p>}
            <div className="mt-2 flex items-center gap-2">
                <input
                    type="color"
                    aria-label={`${label}: pick a colour`}
                    value={value.toLowerCase()}
                    onChange={(e) => {
                        setDraft(null);
                        onChange(e.target.value.toUpperCase());
                    }}
                    className={`h-11 w-12 shrink-0 cursor-pointer rounded-xl border border-white/20 bg-transparent p-1 ${studioFocus}`}
                />
                <input
                    id={id}
                    value={text}
                    spellCheck={false}
                    maxLength={7}
                    onChange={(e) => {
                        setDraft(e.target.value);
                        const hex = normalizeHex(e.target.value);
                        if (hex) onChange(hex);
                    }}
                    onBlur={() => setDraft(null)}
                    aria-invalid={!valid}
                    aria-label={`${label}: hex code`}
                    className={`h-11 w-full min-w-0 rounded-xl border bg-white/[0.05] px-3 font-mono text-sm uppercase text-mochingo-warm-oat outline-none transition-colors focus:border-mochingo-warm-oat/70 ${
                        valid ? 'border-white/15' : 'border-red-400'
                    }`}
                />
            </div>
            {!valid && <p className="mt-1.5 text-xs text-red-300">Enter a colour like #1B4332.</p>}
        </div>
    );
}

// ─── Switch ──────────────────────────────────────────────────────────────────

export function SwitchRow({
    label, hint, checked, onChange,
}: {
    label: string;
    hint?: string;
    checked: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <p className="text-sm font-bold">{label}</p>
                {hint && <p className="mt-1 text-xs leading-relaxed text-mochingo-warm-oat/55">{hint}</p>}
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label}
                onClick={() => onChange(!checked)}
                className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border transition-colors ${studioFocus} ${
                    checked ? 'border-mochingo-warm-oat bg-mochingo-warm-oat' : 'border-white/25 bg-white/10'
                }`}
            >
                <span
                    aria-hidden
                    className={`absolute top-0.5 h-5.5 w-5.5 rounded-full transition-all ${
                        checked ? 'left-[22px] bg-mochingo-rich-black' : 'left-0.5 bg-mochingo-warm-oat/70'
                    }`}
                    style={{ width: 22, height: 22 }}
                />
            </button>
        </div>
    );
}

// ─── Notes + collapsible ─────────────────────────────────────────────────────

export function Note({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: React.ReactNode }) {
    return (
        <p
            role={tone === 'warn' ? 'status' : undefined}
            className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                tone === 'warn' ? 'bg-amber-400/15 text-amber-100' : 'bg-white/[0.06] text-mochingo-warm-oat/70'
            }`}
        >
            {children}
        </p>
    );
}

export function Collapsible({
    id, title, subtitle, icon, defaultOpen = false, children,
}: {
    id: string;
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    defaultOpen?: boolean;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="rounded-2xl border border-white/12 bg-white/[0.03]">
            <button
                type="button"
                id={`${id}-trigger`}
                aria-expanded={open}
                aria-controls={`${id}-panel`}
                onClick={() => setOpen((o) => !o)}
                className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ${studioFocus}`}
            >
                {icon && <span className="text-mochingo-warm-oat/70" aria-hidden>{icon}</span>}
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{title}</span>
                    {subtitle && <span className="block truncate text-xs text-mochingo-warm-oat/50">{subtitle}</span>}
                </span>
                <ChevronDown size={18} aria-hidden className={`shrink-0 text-mochingo-warm-oat/60 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-trigger`} className="space-y-6 border-t border-white/10 px-4 pb-5 pt-5">
                    {children}
                </div>
            )}
        </div>
    );
}
