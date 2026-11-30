'use client';

/**
 * Premium form controls for the catalog screens: Select, CurrencyPicker, PhoneField,
 * DateField and ExpiryPicker. All dark-themed to sit inside the admin portal and owner dashboard.
 * Built on Radix (accessible, keyboard friendly) with our own styling instead of the browser defaults.
 */
import { useMemo, useState } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as Popover from '@radix-ui/react-popover';
import { addDays, addMonths, addYears, eachDayOfInterval, endOfMonth, endOfWeek, format, isBefore, isSameDay, isSameMonth, startOfDay, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COUNTRIES, CURRENCIES, currencyInfo, splitPhone, type Country } from '@/lib/storeData';
import { focusRing, inputCls } from './kit';

const EMPTY = '__none__';

const triggerCls = cn(
    'flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 text-left text-[15px] text-mochingo-warm-oat transition-colors',
    'hover:border-white/25 focus:border-mochingo-warm-oat/60 focus:outline-none data-[state=open]:border-mochingo-warm-oat/60 disabled:cursor-not-allowed disabled:opacity-50'
);
const panelCls = 'z-[120] overflow-hidden rounded-2xl border border-white/14 bg-[#101010] text-mochingo-warm-oat shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)]';

// ─── Select ──────────────────────────────────────────────────────────────────

export interface SelectOption {
    value: string;
    label: string;
    /** Small second line, e.g. a price. */
    hint?: string;
    disabled?: boolean;
}

export function Select({ value, onChange, options, placeholder = 'Choose', disabled, className, ariaLabel }: {
    value: string;
    onChange: (v: string) => void;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    ariaLabel?: string;
}) {
    return (
        <SelectPrimitive.Root value={value === '' ? EMPTY : value} onValueChange={(v) => onChange(v === EMPTY ? '' : v)} disabled={disabled}>
            <SelectPrimitive.Trigger aria-label={ariaLabel} className={cn(triggerCls, className)}>
                <span className="min-w-0 flex-1 truncate">
                    <SelectPrimitive.Value placeholder={<span className="text-mochingo-warm-oat/40">{placeholder}</span>} />
                </span>
                <SelectPrimitive.Icon>
                    <ChevronDown className="h-4 w-4 text-mochingo-warm-oat/55" aria-hidden />
                </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPrimitive.Portal>
                <SelectPrimitive.Content position="popper" sideOffset={6} className={cn(panelCls, 'w-[var(--radix-select-trigger-width)] min-w-[200px] max-h-[min(340px,var(--radix-select-content-available-height))]')}>
                    <SelectPrimitive.Viewport className="p-1.5">
                        {options.map((o) => (
                            <SelectPrimitive.Item
                                key={o.value === '' ? EMPTY : o.value}
                                value={o.value === '' ? EMPTY : o.value}
                                disabled={o.disabled}
                                className="relative flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-xl py-2 pl-3.5 pr-10 text-[15px] outline-none data-[disabled]:opacity-40 data-[highlighted]:bg-white/[0.08] data-[state=checked]:font-semibold"
                            >
                                <span className="min-w-0 flex-1">
                                    <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                                    {o.hint && <span className="block text-xs font-normal text-mochingo-warm-oat/50">{o.hint}</span>}
                                </span>
                                <SelectPrimitive.ItemIndicator className="absolute right-3.5">
                                    <Check className="h-4 w-4" aria-hidden />
                                </SelectPrimitive.ItemIndicator>
                            </SelectPrimitive.Item>
                        ))}
                    </SelectPrimitive.Viewport>
                </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
    );
}

// ─── Searchable list in a popover (shared by currency and country pickers) ───

function SearchList<T>({ items, getKey, getText, render, selectedKey, onPick, placeholder }: {
    items: T[];
    getKey: (t: T) => string;
    getText: (t: T) => string;
    render: (t: T) => React.ReactNode;
    selectedKey: string;
    onPick: (t: T) => void;
    placeholder: string;
}) {
    const [q, setQ] = useState('');
    const shown = useMemo(() => {
        const n = q.trim().toLowerCase();
        return n ? items.filter((i) => getText(i).toLowerCase().includes(n)) : items;
    }, [q, items, getText]);
    return (
        <div>
            <div className="relative border-b border-white/10 p-2">
                <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-mochingo-warm-oat/40" aria-hidden />
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-10 w-full rounded-lg bg-white/[0.05] pl-9 pr-3 text-[15px] text-mochingo-warm-oat placeholder:text-mochingo-warm-oat/40 focus:outline-none" />
            </div>
            <ul role="listbox" className="max-h-64 overflow-y-auto p-1.5">
                {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-mochingo-warm-oat/50">Nothing matches “{q}”.</li>}
                {shown.map((i) => {
                    const k = getKey(i);
                    const on = k === selectedKey;
                    return (
                        <li key={k} role="option" aria-selected={on}>
                            <button type="button" onClick={() => onPick(i)} className={cn('flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] hover:bg-white/[0.08]', focusRing, on && 'bg-white/[0.06] font-semibold')}>
                                <span className="min-w-0 flex-1">{render(i)}</span>
                                {on && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

// ─── Currency ────────────────────────────────────────────────────────────────

export function CurrencyPicker({ value, onChange, disabled }: { value: string; onChange: (code: string) => void; disabled?: boolean }) {
    const [open, setOpen] = useState(false);
    const info = currencyInfo(value);
    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger disabled={disabled} className={triggerCls} aria-label="Currency">
                <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-7 min-w-9 items-center justify-center rounded-lg bg-white/10 px-1.5 text-[13px] font-bold">{info?.symbol || value || '?'}</span>
                    <span className="truncate">
                        <span className="font-semibold">{value || 'Choose'}</span>
                        {info && <span className="ml-2 text-mochingo-warm-oat/55">{info.name}</span>}
                    </span>
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-mochingo-warm-oat/55" aria-hidden />
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content align="start" sideOffset={6} className={cn(panelCls, 'w-[min(360px,calc(100vw-2rem))]')}>
                    <SearchList
                        items={CURRENCIES}
                        getKey={(c) => c.code}
                        getText={(c) => `${c.code} ${c.name}`}
                        selectedKey={value}
                        placeholder="Search currency"
                        onPick={(c) => {
                            onChange(c.code);
                            setOpen(false);
                        }}
                        render={(c) => (
                            <span className="flex items-center gap-3">
                                <span className="flex h-7 min-w-9 items-center justify-center rounded-lg bg-white/10 px-1.5 text-[13px] font-bold">{c.symbol}</span>
                                <span>
                                    <span className="font-semibold">{c.code}</span>
                                    <span className="ml-2 text-mochingo-warm-oat/55">{c.name}</span>
                                </span>
                            </span>
                        )}
                    />
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

// ─── Phone with country code ─────────────────────────────────────────────────

/** Value in and out is digits only with the country code first, e.g. 917012254579. */
export function PhoneField({ value, onChange, placeholder = 'Phone number', ariaLabel = 'Phone number', disabled }: {
    value: string;
    onChange: (full: string) => void;
    placeholder?: string;
    ariaLabel?: string;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const parsed = splitPhone(value);
    // Keep the chosen country even while the number box is empty.
    const [picked, setPicked] = useState<Country | null>(null);
    const country = value ? parsed.country : picked || parsed.country;
    const national = value ? parsed.national : '';

    const emit = (c: Country, nat: string) => {
        const clean = nat.replace(/\D/g, '').replace(/^0+/, '');
        onChange(clean ? `${c.dial}${clean}` : '');
    };

    return (
        <div className="flex gap-2">
            <Popover.Root open={open} onOpenChange={setOpen}>
                <Popover.Trigger disabled={disabled} aria-label={`Country code, currently +${country.dial} ${country.name}`} className={cn(triggerCls, 'w-[104px] shrink-0 px-3')}>
                    <span className="font-semibold tabular-nums">+{country.dial}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-mochingo-warm-oat/55" aria-hidden />
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content align="start" sideOffset={6} className={cn(panelCls, 'w-[min(340px,calc(100vw-2rem))]')}>
                        <SearchList
                            items={COUNTRIES}
                            getKey={(c) => c.iso}
                            getText={(c) => `${c.name} +${c.dial} ${c.iso}`}
                            selectedKey={country.iso}
                            placeholder="Search country or code"
                            onPick={(c) => {
                                setPicked(c);
                                emit(c, national);
                                setOpen(false);
                            }}
                            render={(c) => (
                                <span className="flex items-center justify-between gap-3">
                                    <span className="truncate">{c.name}</span>
                                    <span className="shrink-0 tabular-nums text-mochingo-warm-oat/55">+{c.dial}</span>
                                </span>
                            )}
                        />
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
            <input
                className={inputCls}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                disabled={disabled}
                value={national}
                placeholder={placeholder}
                aria-label={ariaLabel}
                onChange={(e) => emit(country, e.target.value)}
            />
        </div>
    );
}

// ─── Calendar and expiry ─────────────────────────────────────────────────────

const toISO = (d: Date) => format(d, 'yyyy-MM-dd');
const fromISO = (s: string): Date | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
};

export function DateField({ value, onChange, min, placeholder = 'Pick a date', disabled }: { value: string; onChange: (iso: string) => void; min?: string; placeholder?: string; disabled?: boolean }) {
    const [open, setOpen] = useState(false);
    const selected = fromISO(value);
    const minDate = min ? fromISO(min) : null;
    const [month, setMonth] = useState<Date>(() => startOfMonth(selected || new Date()));

    const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) });
    const today = startOfDay(new Date());

    return (
        <Popover.Root
            open={open}
            onOpenChange={(o) => {
                setOpen(o);
                if (o) setMonth(startOfMonth(selected || new Date()));
            }}
        >
            <Popover.Trigger disabled={disabled} className={triggerCls} aria-label={selected ? `Date: ${format(selected, 'd MMMM yyyy')}` : placeholder}>
                <span className={cn('flex items-center gap-2.5', !selected && 'text-mochingo-warm-oat/40')}>
                    <CalendarDays className="h-4 w-4 shrink-0 text-mochingo-warm-oat/60" aria-hidden />
                    {selected ? format(selected, 'd MMM yyyy') : placeholder}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-mochingo-warm-oat/55" aria-hidden />
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content align="start" sideOffset={6} className={cn(panelCls, 'w-[304px] p-3')}>
                    <div className="mb-2 flex items-center justify-between">
                        <button type="button" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month" className={cn('flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10', focusRing)}>
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <p className="text-[15px] font-bold" aria-live="polite">{format(month, 'MMMM yyyy')}</p>
                        <button type="button" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month" className={cn('flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10', focusRing)}>
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="grid grid-cols-7 text-center text-xs text-mochingo-warm-oat/45" aria-hidden>
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                            <span key={i} className="py-1.5">{d}</span>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-y-0.5" role="grid">
                        {days.map((d) => {
                            const inMonth = isSameMonth(d, month);
                            const on = selected ? isSameDay(d, selected) : false;
                            const blocked = minDate ? isBefore(d, startOfDay(minDate)) : false;
                            return (
                                <button
                                    key={d.toISOString()}
                                    type="button"
                                    disabled={blocked}
                                    aria-label={format(d, 'd MMMM yyyy')}
                                    aria-pressed={on}
                                    onClick={() => {
                                        onChange(toISO(d));
                                        setOpen(false);
                                    }}
                                    className={cn(
                                        'mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm tabular-nums transition-colors disabled:opacity-25',
                                        focusRing,
                                        on ? 'bg-mochingo-warm-oat font-bold text-mochingo-rich-black' : 'hover:bg-white/10',
                                        !inMonth && !on && 'text-mochingo-warm-oat/30',
                                        isSameDay(d, today) && !on && 'ring-1 ring-mochingo-warm-oat/50'
                                    )}
                                >
                                    {format(d, 'd')}
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-2 flex justify-between border-t border-white/10 pt-2">
                        <button type="button" onClick={() => { onChange(toISO(new Date())); setOpen(false); }} className={cn('h-9 rounded-full px-4 text-[13px] font-semibold hover:bg-white/10', focusRing)}>
                            Today
                        </button>
                        {value && (
                            <button type="button" onClick={() => { onChange(''); setOpen(false); }} className={cn('h-9 rounded-full px-4 text-[13px] font-semibold text-mochingo-warm-oat/60 hover:bg-white/10', focusRing)}>
                                Clear
                            </button>
                        )}
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

export const EXPIRY_PRESETS: { id: string; label: string; date: () => Date }[] = [
    { id: '1m', label: '1 month', date: () => addMonths(new Date(), 1) },
    { id: '3m', label: '3 months', date: () => addMonths(new Date(), 3) },
    { id: '6m', label: '6 months', date: () => addMonths(new Date(), 6) },
    { id: '1y', label: '1 year', date: () => addYears(new Date(), 1) },
    { id: '2y', label: '2 years', date: () => addYears(new Date(), 2) },
];

/** The preset that best matches a plan's length in days (so a 365-day plan lands on "1 year"). */
export const defaultExpiryFor = (days: number): string => {
    const months = Math.max(1, Math.round(days / 30.44));
    return toISO(addMonths(new Date(), months));
};

/** Quick presets plus a calendar. Value is yyyy-mm-dd (the last day the store is active). */
export function ExpiryPicker({ value, onChange, extendFrom }: { value: string; onChange: (iso: string) => void; extendFrom?: string }) {
    // When renewing, presets count from the current end date if it is still in the future.
    const base = (() => {
        const from = extendFrom ? fromISO(extendFrom) : null;
        return from && from > new Date() ? from : new Date();
    })();
    const presetDate = (id: string) => {
        const months = { '1m': 1, '3m': 3, '6m': 6, '1y': 12, '2y': 24 }[id] as number;
        return toISO(addMonths(base, months));
    };
    return (
        <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick lengths">
                {EXPIRY_PRESETS.map((p) => {
                    const iso = presetDate(p.id);
                    const on = value === iso;
                    return (
                        <button key={p.id} type="button" aria-pressed={on} onClick={() => onChange(iso)} className={cn('h-10 rounded-full border px-4 text-sm font-semibold transition-colors', focusRing, on ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/15 text-mochingo-warm-oat/80 hover:border-white/35')}>
                            {p.label}
                        </button>
                    );
                })}
            </div>
            <DateField value={value} onChange={onChange} min={toISO(addDays(new Date(), -3650))} placeholder="Or pick an exact date" />
        </div>
    );
}
