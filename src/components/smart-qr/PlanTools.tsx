'use client';

/** Tools for one plan: create QR codes (one or many with a PDF), choose which codes count scans, buy more. */
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Download, Loader2, QrCode, Search } from 'lucide-react';
import { PDF_LAYOUTS, PDF_PER_PAGE_OPTIONS, downloadBulkPdf, pdfPageCount, printedCode, type PerPage } from '@/lib/smartQrDesign';
import {
    LEVEL_INFO, SMART_LEVELS, errorText, freeAllowance, freeCodes, smartApi, totalQty,
    type Licence, type SmartLevel, type SmartQr,
} from '@/lib/smartQrApi';
import { useSmartCartStore } from '@/store/smartCartStore';
import { initialBulkLinks, resolveBulkLinks, type BulkLinkState } from '@/lib/smartQrBulk';
import BulkLinks from './BulkLinks';
import { ErrorNote, FieldError, Sheet, btnDark, btnLine, field, fieldInvalid } from './ui';

const LEVEL_NAME: Record<SmartLevel, string> = { basic: 'Off', count: 'Scan count', analytics: 'Analytics' };

/** "Basic / Scan count / Analytics" switch for one QR. A level with no free spot is disabled until one is turned off elsewhere. */
export function LevelSwitch({ value, licence, name, busy = false, disabled = false, onPick }: {
    value: SmartLevel;
    licence: Licence;
    name: string;
    busy?: boolean;
    disabled?: boolean;
    onPick: (level: SmartLevel) => void;
}) {
    return (
        <div role="radiogroup" aria-label={`Scan counting for ${name}`} className="inline-flex max-w-full rounded-full border border-mochingo-rich-black/25 bg-white/60 p-0.5">
            {SMART_LEVELS.map((level) => {
                const selected = value === level;
                const full = !selected && level !== 'basic' && freeAllowance(licence, level) <= 0;
                return (
                    <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={disabled || busy || full}
                        title={full ? `All ${licence.slots[level]} ${LEVEL_INFO[level].name} spots are in use. Turn one off on another QR first.` : LEVEL_INFO[level].summary}
                        onClick={() => !selected && onPick(level)}
                        className={`min-h-[40px] whitespace-nowrap rounded-full px-3.5 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-mochingo-rich-black disabled:cursor-not-allowed ${
                            selected ? 'bg-mochingo-rich-black text-mochingo-warm-oat' : full ? 'text-mochingo-rich-black/30 line-through' : 'hover:bg-mochingo-rich-black/10'
                        }`}
                    >
                        {LEVEL_NAME[level]}
                    </button>
                );
            })}
        </div>
    );
}

/** How many Scan count / Analytics spots are in use, as small bars. */
export function Meters({ licence, dark = false }: { licence: Licence; dark?: boolean }) {
    return (
        <dl className="grid gap-3 sm:grid-cols-2">
            {(['count', 'analytics'] as const).filter((l) => licence.slots[l] > 0).map((level) => {
                const total = licence.slots[level];
                const used = licence.used[level];
                return (
                    <div key={level}>
                        <dt className={`flex justify-between text-sm ${dark ? 'text-mochingo-warm-oat/80' : 'text-mochingo-rich-black/70'}`}>
                            <span>{LEVEL_INFO[level].name}</span>
                            <span className="font-bold">{used} of {total} in use</span>
                        </dt>
                        <dd aria-hidden className={`mt-1.5 h-2 rounded-full ${dark ? 'bg-white/15' : 'bg-mochingo-rich-black/10'}`}>
                            <span className={`block h-2 rounded-full ${dark ? 'bg-mochingo-warm-oat' : 'bg-mochingo-rich-black'}`} style={{ width: `${Math.min(100, (used / Math.max(1, total)) * 100)}%` }} />
                        </dd>
                    </div>
                );
            })}
        </dl>
    );
}

export const byName = (a: SmartQr, b: SmartQr) => a.label.localeCompare(b.label, undefined, { numeric: true });

// ─── Create ──────────────────────────────────────────────────────────────────

export function CreateSheet({ licence, onClose, onChooseScanCounting }: {
    licence: Licence;
    onClose: () => void;
    onChooseScanCounting: () => void;
}) {
    // Decided once when the panel opens: creating codes changes the plan behind it, which must not swap the screen.
    const [room] = useState(() => freeCodes(licence));
    const [mode, setMode] = useState<'one' | 'many'>('one');
    const [finished, setFinished] = useState(false);
    return (
        <Sheet title="Create QR codes" onClose={onClose}>
            {room > 1 && !finished && (
                <div role="tablist" aria-label="How many" className="mb-5 grid grid-cols-2 gap-1 rounded-full border border-mochingo-rich-black/20 p-1">
                    {([['one', 'One QR'], ['many', `Many at once (${room} left)`]] as const).map(([key, label]) => (
                        <button key={key} type="button" role="tab" aria-selected={mode === key} onClick={() => setMode(key)}
                            className={`min-h-[44px] rounded-full px-3 text-sm font-bold ${mode === key ? 'bg-mochingo-rich-black text-mochingo-warm-oat' : ''}`}>
                            {label}
                        </button>
                    ))}
                </div>
            )}
            {mode === 'one' || room <= 1
                ? <CreateOne licence={licence} />
                : <CreateMany licence={licence} onClose={onClose} onChooseScanCounting={onChooseScanCounting} onCreated={() => setFinished(true)} />}
        </Sheet>
    );
}

function CreateOne({ licence }: { licence: Licence }) {
    const router = useRouter();
    const client = useQueryClient();
    const levels = SMART_LEVELS.filter((l) => freeAllowance(licence, l) > 0);
    const [level, setLevel] = useState<SmartLevel>(levels[0] ?? 'basic');
    const [label, setLabel] = useState('');
    const [url, setUrl] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);
    const nameError = submitted && !label.trim() ? 'Enter a name for this QR, for example “Table menu”.' : null;
    const linkError = submitted && !url.trim() ? 'Enter the link this QR should open.' : null;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        if (!label.trim() || !url.trim()) return;
        setBusy(true);
        setError(null);
        try {
            const qr = await smartApi.createQr({ licence_id: licence.id, level, label, destination_url: url });
            void client.invalidateQueries({ queryKey: ['smart-dashboard'] });
            router.push(`/smart-qr/qr/${qr.id}`);
        } catch (err) {
            setError(errorText(err));
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} noValidate className="space-y-5">
            <fieldset>
                <legend className="text-sm font-bold">Should this QR count scans?</legend>
                <div className="mt-2 grid gap-2">
                    {SMART_LEVELS.map((l) => {
                        const left = freeAllowance(licence, l);
                        const none = left <= 0;
                        return (
                            <label key={l} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 ${level === l ? 'border-mochingo-rich-black bg-white' : 'border-mochingo-rich-black/20'} ${none ? 'cursor-not-allowed opacity-45' : ''}`}>
                                <input type="radio" name="level" className="h-5 w-5 shrink-0 accent-black" checked={level === l} disabled={none} onChange={() => setLevel(l)} />
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-bold">{l === 'basic' ? 'No counting' : LEVEL_INFO[l].name}</span>
                                    <span className="block text-xs text-mochingo-rich-black/60">{l === 'basic' ? 'Just change the link any time.' : LEVEL_INFO[l].summary}</span>
                                </span>
                                <span className="shrink-0 text-xs font-bold">{l === 'basic' ? '' : none ? 'None left' : `${left} left`}</span>
                            </label>
                        );
                    })}
                </div>
                <p className="mt-2 text-xs text-mochingo-rich-black/60">You can change this later and give the spot to another QR.</p>
            </fieldset>
            <label className="block text-sm font-semibold">
                Name
                <input maxLength={80} aria-invalid={!!nameError} aria-describedby={nameError ? 'one-name-error' : undefined} className={`${field} mt-1.5 ${nameError ? fieldInvalid : ''}`} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Table menu" />
                <FieldError id="one-name-error">{nameError}</FieldError>
            </label>
            <label className="block text-sm font-semibold">
                Link it should open
                <input inputMode="url" autoCapitalize="off" spellCheck={false} aria-invalid={!!linkError} aria-describedby={linkError ? 'one-link-error' : undefined} className={`${field} mt-1.5 ${linkError ? fieldInvalid : ''}`} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://your-website.com" />
                <FieldError id="one-link-error">{linkError}</FieldError>
            </label>
            {error && <ErrorNote>{error}</ErrorNote>}
            <button type="submit" disabled={busy} className={`w-full ${btnDark}`}>
                {busy && <Loader2 size={16} className="animate-spin" aria-hidden />} Create QR code
            </button>
        </form>
    );
}

/** Pick how many QR codes go on each PDF page, then download. Used right after creating and from the plan page. */
export function PdfOptions({ codes }: { codes: SmartQr[] }) {
    const [perPage, setPerPage] = useState<PerPage>(codes.length >= 12 ? 12 : codes.length >= 6 ? 6 : codes.length >= 4 ? 4 : 1);
    const [progress, setProgress] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const pages = pdfPageCount(codes.length, perPage);

    const download = async () => {
        setError(null);
        setProgress(0);
        try {
            await downloadBulkPdf(codes, perPage, setProgress);
        } catch {
            setError('The PDF could not be made. Please try again.');
        } finally {
            setProgress(null);
        }
    };

    return (
        <div className="space-y-4">
            <fieldset>
                <legend className="text-sm font-bold">How many QR codes on each page?</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {PDF_PER_PAGE_OPTIONS.map((n) => (
                        <label key={n} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 ${perPage === n ? 'border-mochingo-rich-black bg-white' : 'border-mochingo-rich-black/20'}`}>
                            <input type="radio" name="per-page" className="h-5 w-5 shrink-0 accent-black" checked={perPage === n} onChange={() => setPerPage(n)} />
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-bold">{PDF_LAYOUTS[n].title}</span>
                                <span className="block text-xs text-mochingo-rich-black/60">{PDF_LAYOUTS[n].hint}</span>
                            </span>
                        </label>
                    ))}
                </div>
                <p className="mt-2 text-xs text-mochingo-rich-black/60">Each QR has its name and code printed underneath. A4 paper.</p>
            </fieldset>
            {error && <ErrorNote>{error}</ErrorNote>}
            <button type="button" className={`w-full ${btnDark}`} disabled={progress !== null || codes.length === 0} onClick={download}>
                {progress !== null ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Download size={16} aria-hidden />}
                {progress !== null ? `Making PDF: ${progress} of ${codes.length}…` : `Download PDF (${codes.length} QR code${codes.length === 1 ? '' : 's'}, ${pages} page${pages === 1 ? '' : 's'})`}
            </button>
        </div>
    );
}

export function PdfSheet({ codes, onClose }: { codes: SmartQr[]; onClose: () => void }) {
    const sorted = [...codes].sort(byName);
    return (
        <Sheet title="Download as PDF" onClose={onClose}>
            <p className="mb-5 text-sm leading-relaxed text-mochingo-rich-black/70">A printable PDF of all {codes.length} QR code{codes.length === 1 ? '' : 's'} on this plan, in name order.</p>
            <PdfOptions codes={sorted} />
        </Sheet>
    );
}

function CreateMany({ licence, onClose, onChooseScanCounting, onCreated }: {
    licence: Licence;
    onClose: () => void;
    onChooseScanCounting: () => void;
    onCreated: () => void;
}) {
    const client = useQueryClient();
    const room = freeCodes(licence);
    const [count, setCount] = useState(room);
    const [prefix, setPrefix] = useState('QR');
    const [start, setStart] = useState('1');
    const [links, setLinks] = useState<BulkLinkState>(initialBulkLinks);
    const [creating, setCreating] = useState(false);
    const [created, setCreated] = useState<SmartQr[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

    const validCount = Number.isInteger(count) && count >= 1 && count <= room;
    // Too many is explained as soon as it is typed; an empty box only after pressing the button.
    const countError = !count
        ? submitted ? 'Enter how many QR codes to create.' : null
        : !Number.isInteger(count) ? 'Enter a whole number, for example 10.'
        : count < 1 ? 'Enter 1 or more.'
        : count > room ? `You can only create ${room} more QR code${room === 1 ? '' : 's'} on this plan. Enter ${room} or fewer.`
        : null;
    const startNum = start.trim() === '' ? NaN : Number(start);
    const validStart = Number.isInteger(startNum) && startNum >= 0 && startNum <= 1_000_000;
    const startError = validStart ? null : start.trim() === '' ? (submitted ? 'Enter the first number, for example 1.' : null) : 'Enter a whole number, 0 or more.';
    const safeCount = validCount ? count : 0;
    const name = prefix.trim() || 'QR';
    const resolved = validCount && validStart ? resolveBulkLinks(links, safeCount, startNum, submitted) : null;
    const lastNumber = validStart ? startNum + safeCount - 1 : 0;
    const linkOf = (i: number) => resolved?.links?.[i];

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        const checked = validCount && validStart ? resolveBulkLinks(links, safeCount, startNum, true) : null;
        if (!validCount || !validStart || !checked || checked.hasErrors) return;
        setError(null);
        setCreating(true);
        try {
            const made = await smartApi.createQrs({
                licence_id: licence.id, count: safeCount, name_prefix: prefix, start_number: startNum,
                ...(checked.links ? { destinations: checked.links } : {}),
            });
            setCreated(made);
            onCreated();
            void client.invalidateQueries({ queryKey: ['smart-dashboard'] });
        } catch (err) {
            setError(errorText(err));
        } finally {
            setCreating(false);
        }
    };

    if (created) {
        return (
            <div className="space-y-5">
                <div className="text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mochingo-rich-black text-mochingo-warm-oat"><Check size={26} aria-hidden /></span>
                    <h3 className="mt-3 text-2xl font-black tracking-tight">{created.length} QR code{created.length === 1 ? '' : 's'} created</h3>
                    <p className="mt-1 text-sm leading-relaxed text-mochingo-rich-black/70">
                        {created[0]?.label} to {created[created.length - 1]?.label}. Download them as a PDF to print, any time.
                    </p>
                </div>
                <PdfOptions codes={created} />
                <div className="flex flex-col gap-2 border-t border-mochingo-rich-black/10 pt-4">
                    <button type="button" className={btnLine} onClick={() => { onClose(); onChooseScanCounting(); }}>Choose which QR codes count scans</button>
                    <button type="button" className="min-h-[44px] text-sm font-semibold underline underline-offset-4" onClick={onClose}>Done</button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={submit} noValidate className="space-y-5">
            <p className="text-sm leading-relaxed text-mochingo-rich-black/70">
                Make many QR codes in one go. You download the PDF afterwards. Every code starts without scan counting; you can choose which ones count scans later.
            </p>
            <label className="block text-sm font-semibold">
                How many?
                <span className="mt-1.5 flex gap-2">
                    <input type="number" inputMode="numeric" aria-invalid={!!countError} aria-describedby={countError ? 'many-count-error' : undefined} className={`${field} ${countError ? fieldInvalid : ''}`} value={count || ''} onChange={(e) => setCount(Number(e.target.value))} />
                    <button type="button" className={`${btnLine} shrink-0`} onClick={() => setCount(room)}>All {room}</button>
                </span>
                <FieldError id="many-count-error">{countError}</FieldError>
            </label>

            <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
                <label className="block text-sm font-semibold">
                    Name them
                    <input maxLength={60} className={`${field} mt-1.5`} value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="Table" />
                </label>
                <label className="block text-sm font-semibold">
                    Start numbering at
                    <input type="number" inputMode="numeric" aria-invalid={!!startError} aria-describedby={startError ? 'many-start-error' : undefined} className={`${field} mt-1.5 ${startError ? fieldInvalid : ''}`} value={start} onChange={(e) => setStart(e.target.value)} />
                    <FieldError id="many-start-error">{startError}</FieldError>
                </label>
            </div>

            <BulkLinks state={links} onChange={setLinks} resolved={resolved} count={safeCount} room={room} onUseCount={setCount} />

            {resolved?.ready && (
                <div className="rounded-2xl border border-mochingo-rich-black/15 bg-white/60 p-3.5 text-sm" aria-live="polite">
                    <p className="font-bold">What you will get</p>
                    <ul className="mt-1.5 space-y-1">
                        <li className="break-all"><span className="text-mochingo-rich-black/60">First:</span> <strong>{name} {startNum}</strong>{linkOf(0) ? <> opens {linkOf(0)}</> : <span className="text-mochingo-rich-black/60"> (link not set yet)</span>}</li>
                        {safeCount > 1 && (
                            <li className="break-all"><span className="text-mochingo-rich-black/60">Last:</span> <strong>{name} {lastNumber}</strong>{linkOf(safeCount - 1) ? <> opens {linkOf(safeCount - 1)}</> : <span className="text-mochingo-rich-black/60"> (link not set yet)</span>}</li>
                        )}
                    </ul>
                    {resolved.links && safeCount > 2 && (
                        <details className="mt-2">
                            <summary className="min-h-[36px] cursor-pointer py-1.5 text-xs font-bold underline underline-offset-4">See all {safeCount}</summary>
                            <ol className="mt-1 max-h-56 space-y-1 overflow-y-auto rounded-xl bg-mochingo-rich-black/5 p-2.5 text-xs">
                                {resolved.links.map((l, i) => (
                                    <li key={i} className="break-all"><strong>{name} {startNum + i}</strong> → {l}</li>
                                ))}
                            </ol>
                        </details>
                    )}
                </div>
            )}

            {error && <ErrorNote>{error}</ErrorNote>}
            <button type="submit" disabled={creating || (!!countError && count > room)} className={`w-full ${btnDark}`}>
                {creating ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <QrCode size={16} aria-hidden />}
                {creating ? 'Creating…' : safeCount > 0 ? `Create ${safeCount} QR code${safeCount === 1 ? '' : 's'}` : 'Create QR codes'}
            </button>
        </form>
    );
}

// ─── Choose which QR codes count scans ───────────────────────────────────────

export function ScanCountingSheet({ licence, qrs, onClose }: { licence: Licence; qrs: SmartQr[]; onClose: () => void }) {
    const client = useQueryClient();
    const [search, setSearch] = useState('');
    const [limit, setLimit] = useState(30);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const pick = async (qr: SmartQr, level: SmartLevel) => {
        setBusyId(qr.id);
        setError(null);
        try {
            await smartApi.setQrLevel(qr.id, level);
            await client.invalidateQueries({ queryKey: ['smart-dashboard'] });
        } catch (err) {
            setError(errorText(err));
        } finally {
            setBusyId(null);
        }
    };

    const needle = search.trim().toLowerCase();
    const sorted = [...qrs].sort(byName);
    const matching = needle ? sorted.filter((q) => `${q.label} ${q.token}`.toLowerCase().includes(needle)) : sorted;

    return (
        <Sheet title="Choose which QR codes count scans" onClose={onClose} wide>
            <div className="space-y-4">
                <div className="rounded-2xl bg-mochingo-rich-black p-4 text-mochingo-warm-oat">
                    <Meters licence={licence} dark />
                    <p className="mt-3 text-xs leading-relaxed text-mochingo-warm-oat/70">
                        When every spot is in use, turn one off on a QR to give it to another. Numbers already collected are kept, and come back if you turn counting on again.
                    </p>
                </div>
                {qrs.length > 6 && (
                    <div className="relative">
                        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-45" aria-hidden />
                        <input type="search" aria-label="Search QR codes" placeholder="Search by name or code" className={`${field} !pl-11`} value={search} onChange={(e) => { setSearch(e.target.value); setLimit(30); }} />
                    </div>
                )}
                <div aria-live="polite">{error && <ErrorNote>{error}</ErrorNote>}</div>
                <ul className="space-y-2">
                    {matching.slice(0, limit).map((qr) => (
                        <li key={qr.id} className="flex flex-col gap-2 rounded-2xl border border-mochingo-rich-black/15 p-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <p className="truncate font-bold">{qr.label}</p>
                                <p className="text-xs text-mochingo-rich-black/55">
                                    <span className="font-mono">{printedCode(qr.token)}</span>
                                    {qr.scan_count !== null && ` · ${qr.scan_count} scan${qr.scan_count === 1 ? '' : 's'}`}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                {busyId === qr.id && <Loader2 size={16} className="animate-spin" aria-hidden />}
                                <LevelSwitch value={qr.level} licence={licence} name={qr.label} busy={busyId !== null} onPick={(level) => pick(qr, level)} />
                            </div>
                        </li>
                    ))}
                </ul>
                {matching.length === 0 && <p className="py-6 text-center text-sm text-mochingo-rich-black/60">{qrs.length === 0 ? 'Create a QR code first.' : 'No QR code matches.'}</p>}
                {matching.length > limit && <button type="button" className={btnLine} onClick={() => setLimit(limit + 50)}>Show more ({matching.length - limit} more)</button>}
                <p className="text-center text-sm text-mochingo-rich-black/65">
                    Need more? <Link href="/smart-qr/dashboard" className="font-bold underline underline-offset-4" onClick={onClose}>Buy more scan counting</Link> from the plan page.
                </p>
            </div>
        </Sheet>
    );
}

// ─── Buy more scan counting ──────────────────────────────────────────────────

export function UpgradeSheet({ licence, onClose }: { licence: Licence; onClose: () => void }) {
    const router = useRouter();
    const setCart = useSmartCartStore((s) => s.setCart);
    const available = (l: SmartLevel) => (l === 'basic' ? licence.slots.basic : freeAllowance(licence, l));
    const fromOptions = SMART_LEVELS.filter((l) => l !== 'analytics' && available(l) > 0);
    const [from, setFrom] = useState<SmartLevel>(fromOptions[0] ?? 'basic');
    const targets = SMART_LEVELS.slice(SMART_LEVELS.indexOf(from) + 1);
    const [picked, setPicked] = useState<SmartLevel>('count');
    const to = targets.includes(picked) ? picked : targets[0];
    const [qty, setQty] = useState(1);
    const [submitted, setSubmitted] = useState(false);
    const max = available(from);
    const qtyError = !qty
        ? submitted ? 'Enter how many spots to upgrade.' : null
        : !Number.isInteger(qty) || qty < 1 ? 'Enter a whole number, 1 or more.'
        : qty > max ? `You can only upgrade ${max} here. Enter ${max} or fewer.`
        : null;

    return (
        <Sheet title="Buy more scan counting" onClose={onClose}>
            <form
                noValidate
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    setSubmitted(true);
                    if (!qty || qty < 1 || qty > max || !Number.isInteger(qty)) return;
                    setCart({ kind: 'upgrade', licence_id: licence.id, from, to, qty });
                    router.push('/smart-qr/checkout');
                }}
            >
                <p className="text-sm leading-relaxed text-mochingo-rich-black/70">
                    Adds more Scan count or Analytics spots to this plan. You then choose which QR codes use them. The total number of QR codes stays the same.
                </p>
                <label className="block text-sm font-semibold">
                    Take from
                    <select className={`${field} mt-1.5`} value={from} onChange={(e) => { setFrom(e.target.value as SmartLevel); setQty(1); }}>
                        {fromOptions.map((l) => <option key={l} value={l}>{l === 'basic' ? 'Plain QR codes' : LEVEL_INFO[l].name} ({available(l)} available)</option>)}
                    </select>
                </label>
                <label className="block text-sm font-semibold">
                    Upgrade to
                    <select className={`${field} mt-1.5`} value={to} onChange={(e) => setPicked(e.target.value as SmartLevel)}>
                        {targets.map((l) => <option key={l} value={l}>{LEVEL_INFO[l].name}</option>)}
                    </select>
                </label>
                <label className="block text-sm font-semibold">
                    How many spots
                    <input type="number" inputMode="numeric" aria-invalid={!!qtyError} aria-describedby={qtyError ? 'upgrade-qty-error' : undefined} className={`${field} mt-1.5 ${qtyError ? fieldInvalid : ''}`} value={qty || ''} onChange={(e) => setQty(Number(e.target.value))} />
                    <FieldError id="upgrade-qty-error">{qtyError}</FieldError>
                </label>
                <button type="submit" className={`w-full ${btnDark}`}>See the price</button>
            </form>
        </Sheet>
    );
}

export { totalQty };
