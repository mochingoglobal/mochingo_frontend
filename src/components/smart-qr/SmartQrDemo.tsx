'use client';

/**
 * "Try Smart QR": make a temporary code, scan it, change where it opens and scan the same code again.
 * Nothing is saved to the database and the code cannot be downloaded; it switches off after a few minutes.
 * Rendered only in the browser (inside the Smart QR tab), so reading sessionStorage during state setup is safe.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ArrowRight, Loader2, QrCode, ScanLine, Timer } from 'lucide-react';
import api from '@/lib/api';
import { DEFAULT_DESIGN, renderDesign } from '@/lib/freeQr';
import { errorText } from '@/lib/smartQrApi';

interface DemoView {
    token: string;
    scan_url: string;
    destination_url: string;
    scans: number;
    changes: number;
    active: boolean;
    expires_in: number;
}

/** Kept for this browser tab only, so a refresh or tab switch does not lose the demo. */
interface Saved {
    token: string;
    key: string;
    scanUrl: string;
    destination: string;
    endsAt: number;
    scans: number;
    changes: number;
    ended: boolean;
}

interface ScanEntry { n: number; url: string }

const STORE = 'mochingo-smart-demo';
const EXAMPLES = [
    { label: 'Wikipedia', url: 'https://www.wikipedia.org' },
    { label: 'YouTube', url: 'https://www.youtube.com' },
    { label: 'Google Maps', url: 'https://maps.google.com' },
];

const call = async <T,>(path: string, body: unknown): Promise<T> => (await api.post(`/smart-qr/demo${path}`, body)).data.data as T;

/**
 * A refresh or tab switch keeps a demo that is still running. A demo that has ended or timed out is dropped,
 * so coming back later (even the next day) starts with a clean form and a new demo.
 */
const readSaved = (): { demo: Saved; log: ScanEntry[] } | null => {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
        if (saved?.demo && !saved.demo.ended && saved.demo.endsAt > Date.now()) return saved;
        sessionStorage.removeItem(STORE);
    } catch {
        /* unreadable or blocked storage: start fresh */
    }
    return null;
};

const field =
    'h-12 w-full min-w-0 rounded-full border-[1.5px] border-mochingo-rich-black/30 bg-white px-5 text-base text-mochingo-rich-black outline-none placeholder:text-mochingo-rich-black/35 focus:border-mochingo-rich-black';
const dark =
    'inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-mochingo-rich-black px-6 text-sm font-bold text-mochingo-warm-oat transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black disabled:cursor-not-allowed disabled:opacity-40';
const line =
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-mochingo-rich-black/25 px-5 text-sm font-semibold transition-colors hover:border-mochingo-rich-black disabled:opacity-40';

const STEPS = [
    ['Make a demo code', 'Give it any link to start with.'],
    ['Scan it', 'See where the code takes people.'],
    ['Change the link', 'Scan the same code again. It now opens the new link.'],
];

export default function SmartQrDemo() {
    const [initial] = useState(readSaved);
    const [demo, setDemo] = useState<Saved | null>(initial?.demo ?? null);
    const [log, setLog] = useState<ScanEntry[]>(initial?.log ?? []);
    const [url, setUrl] = useState(initial?.demo.destination ?? '');
    const [busy, setBusy] = useState<'create' | 'change' | 'scan' | 'end' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());

    const secondsLeft = demo ? Math.max(0, Math.ceil((demo.endsAt - now) / 1000)) : 0;
    const ended = !!demo && (demo.ended || secondsLeft === 0);
    const live = !!demo && !ended;
    const step = !demo ? 0 : ended ? 3 : demo.changes > 0 ? 2 : 1;

    useEffect(() => {
        try {
            if (demo) sessionStorage.setItem(STORE, JSON.stringify({ demo, log }));
        } catch {
            /* storage can be blocked; the demo still works until the page is left */
        }
    }, [demo, log]);

    useEffect(() => {
        if (!live) return;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [live]);

    // Real phone scans happen elsewhere, so ask the server for the numbers while the demo is on.
    useQuery({
        queryKey: ['smart-demo', demo?.token],
        enabled: live,
        refetchInterval: 4000,
        retry: false,
        gcTime: 0,
        queryFn: async () => {
            try {
                const status = await call<DemoView>(`/${demo!.token}/status`, { edit_key: demo!.key });
                setDemo((d) => (d && d.token === status.token ? { ...d, scans: status.scans, ended: d.ended || !status.active } : d));
                return status;
            } catch (err) {
                if (isAxiosError(err) && err.response?.status === 404) setDemo((d) => (d ? { ...d, ended: true } : d));
                throw err;
            }
        },
    });

    const run = async (what: NonNullable<typeof busy>, job: () => Promise<void>) => {
        setBusy(what);
        setError(null);
        setNotice(null);
        try {
            await job();
        } catch (err) {
            if (isAxiosError(err) && (err.response?.status === 410 || (err.response?.status === 404 && demo))) {
                setDemo((d) => (d ? { ...d, ended: true } : d));
            } else setError(errorText(err));
        } finally {
            setBusy(null);
        }
    };

    const create = (e: React.FormEvent) => {
        e.preventDefault();
        void run('create', async () => {
            const made = await call<DemoView & { edit_key: string }>('', { destination_url: url });
            setNow(Date.now());
            setLog([]);
            setUrl(made.destination_url);
            setDemo({
                token: made.token, key: made.edit_key, scanUrl: made.scan_url, destination: made.destination_url,
                endsAt: Date.now() + made.expires_in * 1000, scans: 0, changes: 0, ended: false,
            });
        });
    };

    const change = (e: React.FormEvent) => {
        e.preventDefault();
        void run('change', async () => {
            const next = await call<DemoView>(`/${demo!.token}/change`, { edit_key: demo!.key, destination_url: url });
            setUrl(next.destination_url);
            setDemo((d) => (d ? { ...d, destination: next.destination_url, changes: next.changes, scans: next.scans } : d));
            setNotice('Changed. The QR code picture is exactly the same. Scan it again.');
        });
    };

    /** Goes through the same server step as a phone scan, without leaving the page. */
    const simulateScan = () =>
        void run('scan', async () => {
            const result = await call<{ state: string; url?: string }>(`/${demo!.token}/resolve`, { user_agent: navigator.userAgent });
            if (result.state !== 'ok' || !result.url) {
                setDemo((d) => (d ? { ...d, ended: true } : d));
                return;
            }
            setDemo((d) => (d ? { ...d, scans: d.scans + 1 } : d));
            setLog((entries) => [{ n: (entries[0]?.n ?? 0) + 1, url: result.url! }, ...entries].slice(0, 5));
        });

    const finish = () =>
        void run('end', async () => {
            await call(`/${demo!.token}/end`, { edit_key: demo!.key });
            setDemo((d) => (d ? { ...d, ended: true } : d));
        });

    /** After a demo ends: clear everything and go back to the first step. */
    const startAgain = () => {
        try {
            sessionStorage.removeItem(STORE);
        } catch {
            /* ignore */
        }
        setDemo(null);
        setLog([]);
        setUrl('');
        setError(null);
        setNotice(null);
        requestAnimationFrame(() => document.getElementById('demo-url')?.focus());
    };

    const localOnly = !!demo && /\/\/(localhost|127\.0\.0\.1)/.test(demo.scanUrl);

    return (
        <section id="try-smart-qr" aria-labelledby="demo-title" className="scroll-mt-24 rounded-[28px] border border-mochingo-rich-black/15 bg-white/50 p-5 sm:p-8 md:scroll-mt-28">
            <h2 id="demo-title" className="text-2xl font-black tracking-tight sm:text-3xl">Try it yourself</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-mochingo-rich-black/65 sm:text-base">
                See how a Smart QR works before you buy. No sign-in needed. The demo code switches off after 10 minutes.
            </p>

            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
                {STEPS.map(([title, text], i) => (
                    <li
                        key={title}
                        aria-current={step === i ? 'step' : undefined}
                        className={`flex gap-3 rounded-2xl border p-4 ${step === i ? 'border-mochingo-rich-black bg-mochingo-rich-black text-mochingo-warm-oat' : 'border-mochingo-rich-black/15'}`}
                    >
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-black ${step === i ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'bg-mochingo-rich-black/10'}`} aria-hidden>{i + 1}</span>
                        <span>
                            <span className="block text-sm font-black">{title}</span>
                            <span className={`mt-0.5 block text-xs leading-relaxed ${step === i ? 'text-mochingo-warm-oat/75' : 'text-mochingo-rich-black/60'}`}>{text}</span>
                        </span>
                    </li>
                ))}
            </ol>

            {!demo && (
                <form onSubmit={create} noValidate className="mt-6">
                    <label htmlFor="demo-url" className="block text-sm font-bold">Which link should your demo code open first?</label>
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                        <input id="demo-url" className={field} inputMode="url" autoCapitalize="off" autoComplete="off" spellCheck={false} placeholder="https://your-website.com" value={url} onChange={(e) => setUrl(e.target.value)} />
                        <button type="submit" className={dark} disabled={busy !== null || !url.trim()}>
                            {busy === 'create' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <QrCode size={18} aria-hidden />} Make demo QR
                        </button>
                    </div>
                    <Examples onPick={setUrl} />
                </form>
            )}

            {demo && (
                <div className="mt-6 grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
                    <div className="rounded-3xl bg-mochingo-rich-black p-4 text-center text-mochingo-warm-oat">
                        <div className="relative mx-auto max-w-[260px] rounded-2xl bg-white p-3">
                            <DemoCode value={demo.scanUrl} dimmed={ended} />
                            {ended && (
                                <span className="absolute inset-0 flex items-center justify-center">
                                    <span className="rounded-full bg-mochingo-rich-black px-5 py-2 text-sm font-black text-mochingo-warm-oat">Demo ended</span>
                                </span>
                            )}
                        </div>
                        {live ? (
                            <p className="mt-3 flex items-center justify-center gap-2 text-sm font-bold">
                                <Timer size={16} aria-hidden /> Ends in <span className="tabular-nums">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</span>
                            </p>
                        ) : <p className="mt-3 text-sm font-bold">This code is switched off</p>}
                        <p className="mt-1 text-xs text-mochingo-warm-oat/60">For trying only. Do not print or share it.</p>
                    </div>

                    {live ? (
                        <div className="min-w-0 space-y-5">
                            <form onSubmit={change} noValidate>
                                <label htmlFor="demo-url" className="block text-sm font-bold">Where the code opens</label>
                                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                                    <input id="demo-url" className={field} inputMode="url" autoCapitalize="off" autoComplete="off" spellCheck={false} value={url} onChange={(e) => setUrl(e.target.value)} />
                                    <button type="submit" className={dark} disabled={busy !== null || !url.trim() || url.trim() === demo.destination}>
                                        {busy === 'change' && <Loader2 size={18} className="animate-spin" aria-hidden />} Change link
                                    </button>
                                </div>
                                <Examples onPick={setUrl} />
                                <p role="status" className="mt-2 min-h-5 text-sm font-semibold">{notice}</p>
                            </form>

                            <div className="rounded-2xl border border-mochingo-rich-black/15 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm"><strong className="text-2xl font-black">{demo.scans}</strong> scan{demo.scans === 1 ? '' : 's'}, <strong className="text-2xl font-black">{demo.changes}</strong> link change{demo.changes === 1 ? '' : 's'}</p>
                                    <button type="button" className={dark} disabled={busy !== null} onClick={simulateScan}>
                                        {busy === 'scan' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ScanLine size={18} aria-hidden />} Test a scan here
                                    </button>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-mochingo-rich-black/60">
                                    {localOnly
                                        ? 'Scanning with a phone works on the live website. On this local address, use “Test a scan here”.'
                                        : 'Or scan the code with your phone camera. Phone scans are counted here too.'}
                                </p>
                                <ul aria-live="polite" className="mt-3 space-y-2">
                                    {log.map((entry, i) => (
                                        <li key={entry.n} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${i === 0 ? 'bg-mochingo-rich-black text-mochingo-warm-oat' : 'bg-mochingo-rich-black/5'}`}>
                                            <span className="min-w-0 break-all">Test scan {entry.n} opens <strong>{entry.url}</strong></span>
                                            <a href={entry.url} target="_blank" rel="noopener noreferrer nofollow" className="shrink-0 font-semibold underline underline-offset-4">Open</a>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <button type="button" className={line} disabled={busy !== null} onClick={finish}>Finish demo</button>
                        </div>
                    ) : (
                        <div className="flex min-w-0 flex-col justify-center rounded-3xl border border-mochingo-rich-black p-6 sm:p-8">
                            <h3 className="text-2xl font-black tracking-tight">Ready for your own?</h3>
                            <p className="mt-2 text-sm leading-relaxed text-mochingo-rich-black/70 sm:text-base">
                                {demo.changes > 0
                                    ? `You changed the link ${demo.changes} time${demo.changes === 1 ? '' : 's'} and the code never changed. `
                                    : 'The demo code has stopped working. '}
                                With your own Smart QR you can print it, design it in your style and keep changing its link for the whole plan.
                            </p>
                            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                                <button type="button" onClick={startAgain} className={dark}>
                                    <QrCode size={18} aria-hidden /> Make a new demo QR
                                </button>
                                <Link href="/smart-qr" className={line}>See Smart QR plans <ArrowRight size={16} aria-hidden /></Link>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {error && <p role="alert" className="mt-4 rounded-2xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        </section>
    );
}

function Examples({ onPick }: { onPick: (url: string) => void }) {
    return (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-mochingo-rich-black/60">
            Or use an example:
            {EXAMPLES.map((x) => (
                <button key={x.url} type="button" onClick={() => onPick(x.url)} className="min-h-[36px] rounded-full border border-mochingo-rich-black/25 px-3 font-semibold text-mochingo-rich-black hover:border-mochingo-rich-black">
                    {x.label}
                </button>
            ))}
        </p>
    );
}

function DemoCode({ value, dimmed }: { value: string; dimmed: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const target = ref.current;
        if (!target) return;
        const art = renderDesign(value, { ...DEFAULT_DESIGN, size: 480 }, null);
        target.width = art.width;
        target.height = art.height;
        target.getContext('2d')?.drawImage(art, 0, 0);
    }, [value]);
    // Once ended the picture is blurred so it cannot be reused.
    return <canvas ref={ref} role="img" aria-label="Demo QR code" onContextMenu={(e) => e.preventDefault()} className={`h-auto w-full ${dimmed ? 'opacity-30 blur-[6px]' : ''}`} />;
}
