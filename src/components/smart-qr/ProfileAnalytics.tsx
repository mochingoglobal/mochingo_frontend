'use client';

/**
 * Profile → "Analytics": scan numbers across the customer's Smart QR codes.
 * Only what was paid for is shown: counts for Scan count and Analytics codes, charts for Analytics codes.
 */
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { LEVEL_INFO, errorText, formatDateTime, smartApi, type SmartQr } from '@/lib/smartQrApi';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import ScanCharts from './ScanCharts';
import { ErrorNote, Loading, btnDark, btnLine, field, panel } from './ui';

const FIRST_ROWS = 8;

function Empty({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
    return (
        <div className={`${panel} mt-6 text-center`}>
            <h2 className="text-xl font-black">{title}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-mochingo-rich-black/65">{text}</p>
            <Link href={href} className={`mt-5 ${btnDark}`}>{action} <ArrowRight size={16} aria-hidden /></Link>
        </div>
    );
}

export default function ProfileAnalytics() {
    const user = useConsumerAuthStore((s) => s.user);
    const query = useQuery({ queryKey: ['smart-dashboard', user?.id], queryFn: smartApi.dashboard, staleTime: 0, retry: false });
    const [picked, setPicked] = useState<string | null>(null);
    const [showAll, setShowAll] = useState(false);

    if (query.isPending) return <Loading label="Loading your scan numbers…" />;
    if (query.isError) return <ErrorNote>{errorText(query.error)}</ErrorNote>;

    const { qrs, licences } = query.data;
    const counted = qrs.filter((q) => q.scan_count !== null).sort((a, b) => (b.scan_count ?? 0) - (a.scan_count ?? 0));
    const charted = counted.filter((q) => q.level === 'analytics');
    const total = counted.reduce((sum, q) => sum + (q.scan_count ?? 0), 0);
    const top = Math.max(1, ...counted.map((q) => q.scan_count ?? 0));
    const lastScan = counted.map((q) => q.last_scanned_at).filter((d): d is string => !!d).sort().pop();
    const selected: SmartQr | undefined = charted.find((q) => q.id === picked) ?? charted[0];

    return (
        <section aria-labelledby="my-analytics">
            <h1 id="my-analytics" className="text-3xl font-black tracking-tight md:text-4xl">Analytics</h1>
            <p className="mt-2 text-sm text-mochingo-rich-black/65">Scans of your Smart QR codes. Times are India time.</p>

            {counted.length === 0 ? (
                licences.length === 0 ? (
                    <Empty title="No Smart QR yet" text="Buy a Smart QR with scan count or analytics to see how often it is scanned." href="/smart-qr" action="See Smart QR plans" />
                ) : qrs.length === 0 ? (
                    <Empty title="Create your first QR code" text="Scan numbers appear here once you create a Scan count or Analytics QR code." href="/smart-qr/dashboard" action="Go to my plans" />
                ) : (
                    <Empty title="Your QR codes do not count scans" text="Basic codes are not counted. Open a code to upgrade it to Scan count or Analytics." href="/profile?tab=qr-codes" action="See my QR codes" />
                )
            ) : (
                <>
                    <dl className="mt-6 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl bg-mochingo-rich-black p-4 text-mochingo-warm-oat">
                            <dt className="text-xs opacity-70">Total scans</dt>
                            <dd className="mt-1 text-4xl font-black tracking-tighter">{total}</dd>
                        </div>
                        <div className="rounded-2xl border border-mochingo-rich-black/15 bg-white/40 p-4">
                            <dt className="text-xs text-mochingo-rich-black/60">Codes counting scans</dt>
                            <dd className="mt-1 text-4xl font-black tracking-tighter">{counted.length}</dd>
                        </div>
                        <div className="rounded-2xl border border-mochingo-rich-black/15 bg-white/40 p-4">
                            <dt className="text-xs text-mochingo-rich-black/60">Last scan</dt>
                            <dd className="mt-2 text-base font-black">{lastScan ? formatDateTime(lastScan) : 'No scans yet'}</dd>
                        </div>
                    </dl>

                    <div className={`${panel} mt-5`}>
                        <h2 className="text-xl font-black tracking-tight">Scans by QR code</h2>
                        <ul className="mt-4 space-y-4">
                            {(showAll ? counted : counted.slice(0, FIRST_ROWS)).map((q) => (
                                <li key={q.id}>
                                    <Link href={`/smart-qr/qr/${q.id}`} className="group block">
                                        <span className="flex items-baseline justify-between gap-3">
                                            <span className="min-w-0 truncate text-sm font-bold underline-offset-4 group-hover:underline">
                                                {q.label}
                                                <span className="ml-2 text-xs font-normal text-mochingo-rich-black/55">{LEVEL_INFO[q.level].name}{q.expired && ', expired'}</span>
                                            </span>
                                            <span className="shrink-0 text-sm font-black tabular-nums">{q.scan_count}</span>
                                        </span>
                                        <span aria-hidden className="mt-1.5 block h-2 rounded-full bg-mochingo-rich-black/10">
                                            <span className="block h-2 rounded-full bg-mochingo-rich-black" style={{ width: `${((q.scan_count ?? 0) / top) * 100}%` }} />
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        {counted.length > FIRST_ROWS && (
                            <button type="button" className={`mt-4 ${btnLine}`} onClick={() => setShowAll(!showAll)}>
                                {showAll ? 'Show fewer' : `Show all ${counted.length}`}
                            </button>
                        )}
                    </div>

                    {selected ? (
                        <div className="mt-5 space-y-3">
                            {charted.length > 1 && (
                                <label className="block max-w-md text-sm font-semibold">
                                    Charts for
                                    <select className={`${field} mt-1.5`} value={selected.id} onChange={(e) => setPicked(e.target.value)}>
                                        {charted.map((q) => <option key={q.id} value={q.id}>{q.label} ({q.scan_count} scans)</option>)}
                                    </select>
                                </label>
                            )}
                            {charted.length === 1 && <p className="text-sm">Charts for <strong>{selected.label}</strong></p>}
                            <ScanCharts key={selected.id} queryKey={selected.id} load={(days) => smartApi.analytics(selected.id, days)} />
                        </div>
                    ) : (
                        <p className="mt-5 rounded-2xl border border-dashed border-mochingo-rich-black/50 p-4 text-sm">
                            Day-wise and time-wise charts need an Analytics QR. Open a code above to upgrade it.
                        </p>
                    )}
                </>
            )}
        </section>
    );
}
