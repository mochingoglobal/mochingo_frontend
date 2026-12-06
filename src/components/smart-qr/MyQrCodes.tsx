'use client';

/**
 * "My QR codes": the one place to see and manage everything bought. Used by the profile's QR Codes tab and by the
 * Smart QR dashboard, so both always look and behave the same. Written for first-time users: plain words, one
 * heading per question ("Your plan", "What would you like to do?", "Your QR codes"), and a short explainer.
 */
import { useEffect, useRef, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
    ArrowRight, ArrowUpCircle, Check, ChevronDown, Copy, Download, Plus, QrCode, RefreshCw, Search, SlidersHorizontal,
} from 'lucide-react';
import { renderDesign } from '@/lib/freeQr';
import { restoreDesign } from '@/lib/smartQrDesign';
import {
    errorText, formatDate, formatDateTime, freeAllowance, freeCodes, smartApi, totalQty,
    type Licence, type SmartLevel, type SmartQr,
} from '@/lib/smartQrApi';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import { useSmartCartStore } from '@/store/smartCartStore';
import { CreateSheet, PdfSheet, ScanCountingSheet, UpgradeSheet, byName } from './PlanTools';
import { ErrorNote, Loading, btnDark, btnLine, field } from './ui';

const LEVEL_WORDS: Record<SmartLevel, string> = {
    basic: 'No scan counting',
    count: 'Counts scans',
    analytics: 'Full analytics',
};

const PAGE_SIZE = 12;

export default function MyQrCodes({ title }: { /** Shows a page heading above the plans (the dashboard page has its own). */ title?: string }) {
    const user = useConsumerAuthStore((s) => s.user);
    const query = useQuery({ queryKey: ['smart-dashboard', user?.id], queryFn: smartApi.dashboard, staleTime: 0, retry: false });

    if (query.isPending) return <Loading label="Loading your QR codes…" />;
    if (query.isError) return <ErrorNote>{errorText(query.error)}</ErrorNote>;
    const { licences, qrs } = query.data;

    return (
        <div className="space-y-10">
            {title && (
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight md:text-4xl">{title}</h1>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-mochingo-rich-black/65">
                            Everything about the QR codes you bought: your plan, your codes, and how often they are scanned.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link href="/smart-qr/dashboard" className={btnLine}>Orders and invoices</Link>
                        <Link href="/smart-qr" className={btnDark}><Plus size={16} aria-hidden /> Buy more</Link>
                    </div>
                </header>
            )}

            {licences.length === 0 ? (
                <NoPlan />
            ) : (
                licences.map((licence) => (
                    <PlanSection key={licence.id} licence={licence} qrs={qrs.filter((q) => q.licence_id === licence.id)} />
                ))
            )}

            <HowItWorks />
        </div>
    );
}

// ─── No plan yet ─────────────────────────────────────────────────────────────

function NoPlan() {
    const steps = [
        ['Choose a plan', 'Pick how many QR codes you need and for how long.'],
        ['Make your QR codes', 'Give each one a name and the link it should open.'],
        ['Print them and change the link any time', 'The printed code keeps working, so you never reprint.'],
    ];
    return (
        <section className="rounded-[28px] border border-mochingo-rich-black/15 bg-white/40 p-6 sm:p-9">
            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">You have no Smart QR plan yet</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-mochingo-rich-black/65">
                A Smart QR is a QR code you can point at a new link whenever you like, even after it is printed.
            </p>
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
                {steps.map(([heading, text], i) => (
                    <li key={heading} className="flex gap-3 rounded-2xl border border-mochingo-rich-black/15 p-4">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mochingo-rich-black text-sm font-black text-mochingo-warm-oat" aria-hidden>{i + 1}</span>
                        <span><span className="block text-sm font-black">{heading}</span><span className="mt-0.5 block text-xs leading-relaxed text-mochingo-rich-black/60">{text}</span></span>
                    </li>
                ))}
            </ol>
            <Link href="/smart-qr" className={`mt-6 ${btnDark}`}>See Smart QR plans <ArrowRight size={16} aria-hidden /></Link>
        </section>
    );
}

// ─── One plan ────────────────────────────────────────────────────────────────

function PlanSection({ licence, qrs }: { licence: Licence; qrs: SmartQr[] }) {
    const router = useRouter();
    const setCart = useSmartCartStore((s) => s.setCart);
    const [tool, setTool] = useState<null | 'create' | 'counting' | 'upgrade' | 'pdf'>(null);
    const [now] = useState(() => Date.now());

    const total = totalQty(licence.slots);
    const made = totalQty(licence.used);
    const room = freeCodes(licence);
    const expires = new Date(licence.expires_at).getTime();
    const msLeft = expires - now;
    const daysLeft = Math.ceil(msLeft / 86_400_000);
    const span = Math.max(1, expires - new Date(licence.starts_at).getTime());
    const timeLeftPct = licence.expired ? 0 : Math.max(3, Math.min(100, (msLeft / span) * 100));
    const endingSoon = !licence.expired && daysLeft <= 7;
    const canCount = licence.slots.count + licence.slots.analytics > 0;
    const canBuyMore = licence.slots.basic > 0 || freeAllowance(licence, 'count') > 0;

    const renew = () => {
        setCart({ kind: 'renew', licence_id: licence.id });
        router.push('/smart-qr/checkout');
    };

    return (
        <section aria-label={`Plan with ${total} QR codes`} className="space-y-6">
            {/* Your plan */}
            <div className={`rounded-[28px] p-5 sm:p-7 ${licence.expired ? 'bg-red-700 text-white' : 'bg-mochingo-rich-black text-mochingo-warm-oat'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-sm font-semibold opacity-70">Your plan</p>
                        <h2 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{total} QR code{total === 1 ? '' : 's'}</h2>
                        <p className="mt-1 text-sm opacity-75">{licence.term.label} plan</p>
                    </div>
                    <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${licence.expired ? 'bg-white text-red-700' : endingSoon ? 'bg-amber-300 text-black' : 'bg-mochingo-warm-oat text-mochingo-rich-black'}`}>
                        {licence.expired ? 'Expired' : endingSoon ? 'Ending soon' : 'Active'}
                    </span>
                </div>

                <div className="mt-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                        <span>{licence.expired ? `Ended on ${formatDate(licence.expires_at)}` : `Valid until ${formatDate(licence.expires_at)}`}</span>
                        {!licence.expired && <span className="font-bold">{daysLeft} day{daysLeft === 1 ? '' : 's'} left</span>}
                    </div>
                    <div aria-hidden className="mt-2 h-2 rounded-full bg-white/20">
                        <span className="block h-2 rounded-full bg-current" style={{ width: `${timeLeftPct}%` }} />
                    </div>
                </div>

                {licence.expired ? (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black/20 p-4">
                        <p className="max-w-xl text-sm leading-relaxed">When someone scans these QR codes they see “QR expired”. Renew your plan to switch them back on.</p>
                        <button type="button" onClick={renew} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-red-700">
                            <RefreshCw size={16} aria-hidden /> Renew plan
                        </button>
                    </div>
                ) : (
                    <dl className="mt-6 grid gap-5 sm:grid-cols-3">
                        <Usage label="QR codes made" used={made} of={total} help="How many of your QR codes you have created so far." />
                        {licence.slots.count > 0 && <Usage label="Scan counting" used={licence.used.count} of={licence.slots.count} help="Shows how many times a QR code is scanned." />}
                        {licence.slots.analytics > 0 && <Usage label="Full analytics" used={licence.used.analytics} of={licence.slots.analytics} help="Counts scans and shows when they happen." />}
                    </dl>
                )}
            </div>

            {/* What would you like to do? */}
            {!licence.expired && (
                <div>
                    <h3 className="text-lg font-black">What would you like to do?</h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <Tile primary icon={Plus} title="Create QR codes" text="Make one, or many at once" disabled={room === 0} disabledText={`You have made all ${total}`} onClick={() => setTool('create')} />
                        <Tile icon={SlidersHorizontal} title="Choose scan counting" text="Pick which QR codes count scans" disabled={!canCount || qrs.length === 0} disabledText={!canCount ? 'Not part of your plan' : 'Create a QR code first'} onClick={() => setTool('counting')} />
                        <Tile icon={Download} title="Download PDF" text="Print all your QR codes" disabled={qrs.length === 0} disabledText="Create a QR code first" onClick={() => setTool('pdf')} />
                        <Tile icon={ArrowUpCircle} title="Add scan counting" text="Get more spots for counting" disabled={!canBuyMore} disabledText="Nothing more to add" onClick={() => setTool('upgrade')} />
                    </div>
                </div>
            )}

            <QrList licence={licence} qrs={qrs} room={room} onCreate={() => setTool('create')} onChooseCounting={() => setTool('counting')} canCount={canCount} />

            {tool === 'create' && <CreateSheet licence={licence} onClose={() => setTool(null)} onChooseScanCounting={() => setTool('counting')} />}
            {tool === 'counting' && <ScanCountingSheet licence={licence} qrs={qrs} onClose={() => setTool(null)} />}
            {tool === 'upgrade' && <UpgradeSheet licence={licence} onClose={() => setTool(null)} />}
            {tool === 'pdf' && <PdfSheet codes={qrs} onClose={() => setTool(null)} />}
        </section>
    );
}

function Usage({ label, used, of, help }: { label: string; used: number; of: number; help: string }) {
    return (
        <div>
            <dt className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-bold">{label}</span>
                <span className="opacity-80"><strong className="text-base">{used}</strong> of {of}</span>
            </dt>
            <dd className="mt-1.5">
                <span aria-hidden className="block h-2 rounded-full bg-white/20"><span className="block h-2 rounded-full bg-current" style={{ width: `${Math.min(100, (used / Math.max(1, of)) * 100)}%` }} /></span>
                <span className="mt-1.5 block text-xs leading-snug opacity-65">{help}</span>
            </dd>
        </div>
    );
}

function Tile({ icon: Icon, title, text, onClick, disabled, disabledText, primary = false }: {
    icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
    title: string;
    text: string;
    onClick: () => void;
    disabled?: boolean;
    disabledText?: string;
    primary?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`flex min-h-[124px] flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black disabled:cursor-not-allowed disabled:opacity-50 ${
                primary ? 'border-mochingo-rich-black bg-mochingo-rich-black text-mochingo-warm-oat hover:opacity-90' : 'border-mochingo-rich-black/15 bg-white/50 hover:border-mochingo-rich-black'
            }`}
        >
            <span className={`flex h-10 w-10 items-center justify-center rounded-full ${primary ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'bg-mochingo-rich-black text-mochingo-warm-oat'}`}><Icon size={18} aria-hidden /></span>
            <span>
                <span className="block text-[15px] font-black leading-tight">{title}</span>
                <span className={`mt-1 block text-xs leading-snug ${primary ? 'text-mochingo-warm-oat/70' : 'text-mochingo-rich-black/60'}`}>{disabled && disabledText ? disabledText : text}</span>
            </span>
        </button>
    );
}

// ─── The QR codes of one plan ────────────────────────────────────────────────

function QrList({ licence, qrs, room, onCreate, onChooseCounting, canCount }: {
    licence: Licence;
    qrs: SmartQr[];
    room: number;
    onCreate: () => void;
    onChooseCounting: () => void;
    canCount: boolean;
}) {
    const [search, setSearch] = useState('');
    const [limit, setLimit] = useState(PAGE_SIZE);
    const sorted = [...qrs].sort(byName);
    const needle = search.trim().toLowerCase();
    const matching = needle ? sorted.filter((q) => `${q.label} ${q.token} ${q.destination_url}`.toLowerCase().includes(needle)) : sorted;

    return (
        <div>
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h3 className="text-lg font-black">Your QR codes{qrs.length > 0 && <span className="ml-2 text-base font-semibold text-mochingo-rich-black/55">{qrs.length}</span>}</h3>
            </div>

            {qrs.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-mochingo-rich-black/40 p-6 text-center">
                    <QrCode className="mx-auto h-9 w-9 text-mochingo-rich-black/50" aria-hidden />
                    <p className="mt-3 font-black">You have not made any QR codes yet</p>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-mochingo-rich-black/65">
                        {licence.expired ? 'Renew your plan to make QR codes.' : `You can make ${room}. Press “Create QR codes” above to start.`}
                    </p>
                    {!licence.expired && room > 0 && <button type="button" className={`mt-4 ${btnDark}`} onClick={onCreate}><Plus size={16} aria-hidden /> Create QR codes</button>}
                </div>
            ) : (
                <>
                    {qrs.length > 6 && (
                        <div className="relative mt-3">
                            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-45" aria-hidden />
                            <input type="search" aria-label="Search your QR codes" placeholder="Search by name, code or link" className={`${field} !pl-11`} value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE_SIZE); }} />
                        </div>
                    )}
                    {needle && matching.length === 0 && <p className="py-8 text-center text-sm text-mochingo-rich-black/60">No QR code matches “{search}”.</p>}
                    <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {matching.slice(0, limit).map((qr) => (
                            <QrCard key={qr.id} qr={qr} expired={licence.expired} canCount={canCount} onChooseCounting={onChooseCounting} />
                        ))}
                    </ul>
                    {matching.length > limit && (
                        <div className="mt-5 text-center">
                            <button type="button" className={btnLine} onClick={() => setLimit(limit + PAGE_SIZE)}>Show more ({matching.length - limit} more)</button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

/** A small picture of the code in its saved colours and shapes (the logo is added in the editor and in downloads). */
function Thumb({ qr, dim }: { qr: SmartQr; dim: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const target = ref.current;
        if (!target) return;
        try {
            const art = renderDesign(qr.scan_url, { ...restoreDesign(qr.design), size: 256 }, null);
            target.width = art.width;
            target.height = art.height;
            target.getContext('2d')?.drawImage(art, 0, 0);
        } catch {
            target.getContext('2d')?.clearRect(0, 0, target.width, target.height);
        }
    }, [qr.scan_url, qr.design]);
    return <canvas ref={ref} role="img" aria-label={`QR code ${qr.label}`} className={`h-full w-full object-contain ${dim ? 'opacity-30' : ''}`} />;
}

function QrCard({ qr, expired, canCount, onChooseCounting }: { qr: SmartQr; expired: boolean; canCount: boolean; onChooseCounting: () => void }) {
    const [copied, setCopied] = useState(false);
    const needsLink = !qr.destination_url;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(qr.scan_url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    const status = expired ? { text: 'Expired', cls: 'bg-red-700 text-white' } : needsLink ? { text: 'Needs a link', cls: 'bg-amber-300 text-black' } : { text: 'Active', cls: 'bg-mochingo-rich-black text-mochingo-warm-oat' };

    return (
        <li className="flex min-w-0 flex-col rounded-2xl border border-mochingo-rich-black/15 bg-white/50 p-4">
            <div className="flex items-start gap-3.5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-mochingo-rich-black/10 bg-white p-1">
                    <Thumb qr={qr} dim={expired} />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h4 className="truncate text-base font-black">{qr.label}</h4>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.cls}`}>{status.text}</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-mochingo-rich-black/60">{LEVEL_WORDS[qr.level]}</p>
                    <p className="mt-2 text-xs text-mochingo-rich-black/55">Opens</p>
                    {needsLink ? (
                        <Link href={`/smart-qr/qr/${qr.id}`} className="text-sm font-bold text-amber-800 underline underline-offset-4">Add a link</Link>
                    ) : (
                        <a href={qr.destination_url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm font-semibold underline-offset-4 hover:underline">{qr.destination_url}</a>
                    )}
                </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-mochingo-rich-black/10 pt-3">
                {qr.scan_count === null ? (
                    <div className="col-span-2 text-xs leading-relaxed text-mochingo-rich-black/60">
                        Scans are not counted for this QR.
                        {canCount && !expired && <> <button type="button" onClick={onChooseCounting} className="font-bold text-mochingo-rich-black underline underline-offset-4">Turn on scan counting</button></>}
                    </div>
                ) : (
                    <>
                        <div><p className="text-xs text-mochingo-rich-black/55">Times scanned</p><p className="text-xl font-black leading-tight">{qr.scan_count}</p></div>
                        <div><p className="text-xs text-mochingo-rich-black/55">Last scanned</p><p className="text-sm font-bold leading-tight">{qr.last_scanned_at ? formatDateTime(qr.last_scanned_at) : 'Not yet'}</p></div>
                    </>
                )}
            </div>

            <p className="mt-3 truncate font-mono text-[11px] text-mochingo-rich-black/45" title="Printed under this QR in your PDF">{qr.token.toUpperCase().match(/.{1,4}/g)?.join('-')}</p>

            <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/smart-qr/qr/${qr.id}`} className={`${btnDark} !min-h-[44px] flex-1`}>{expired ? 'View' : 'Edit and download'} <ArrowRight size={15} aria-hidden /></Link>
                <button type="button" onClick={copy} className={btnLine} aria-label={`Copy the scan link of ${qr.label}`}>
                    {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {copied ? 'Copied' : 'Copy link'}
                </button>
            </div>
        </li>
    );
}

// ─── Explainer ───────────────────────────────────────────────────────────────

function HowItWorks() {
    const items = [
        ['What is a Smart QR?', 'A QR code you can point at a different link whenever you like. The printed code never changes, so you do not need to reprint it.'],
        ['What is scan counting?', 'It counts how many times a QR code is scanned. Full analytics also shows on which days and at what time of day.'],
        ['Can I move scan counting to another QR?', 'Yes. Turn it off on one QR code and turn it on for another, as often as you like. The numbers already collected are kept.'],
        ['How do I change where a QR code goes?', 'Open the QR code with “Edit and download”, type the new link and press Save. Anyone who scans it from then on sees the new link.'],
        ['What happens when my plan ends?', 'The QR codes show “QR expired” until you renew. Your QR codes and their numbers are kept, so renewing switches everything back on.'],
    ];
    return (
        <details className="group rounded-2xl border border-mochingo-rich-black/15 bg-white/40">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-base font-black [&::-webkit-details-marker]:hidden">
                New here? How this works
                <ChevronDown size={18} aria-hidden className="shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <dl className="space-y-4 border-t border-mochingo-rich-black/10 px-5 py-5">
                {items.map(([q, a]) => (
                    <div key={q}>
                        <dt className="text-sm font-black">{q}</dt>
                        <dd className="mt-1 max-w-2xl text-sm leading-relaxed text-mochingo-rich-black/70">{a}</dd>
                    </div>
                ))}
            </dl>
        </details>
    );
}
