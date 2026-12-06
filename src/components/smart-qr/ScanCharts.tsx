'use client';

/** Day-wise and time-of-day scan charts (single series, plain CSS bars, with a table for screen readers). */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { errorText, type Analytics } from '@/lib/smartQrApi';
import { ErrorNote, Loading, btnDark, btnLine, panel } from './ui';

const dayLabel = (date: string) =>
    new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;

function Bars({ title, rows, axis }: { title: string; rows: { key: string; label: string; count: number }[]; axis: string[] }) {
    const max = Math.max(1, ...rows.map((r) => r.count));
    const [active, setActive] = useState<number | null>(null);
    const shown = active !== null ? rows[active] : null;
    return (
        <figure>
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-black">{title}</span>
                <span className="text-sm text-mochingo-rich-black/65">
                    {shown ? `${shown.label}: ${shown.count} scan${shown.count === 1 ? '' : 's'}` : `Highest: ${Math.max(0, ...rows.map((r) => r.count))}`}
                </span>
            </figcaption>
            <div aria-hidden className="mt-3 flex h-36 items-end gap-px border-b border-mochingo-rich-black/30 sm:gap-0.5" onMouseLeave={() => setActive(null)}>
                {rows.map((r, i) => (
                    <button
                        key={r.key} type="button" tabIndex={-1} title={`${r.label}: ${r.count}`}
                        onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}
                        className="flex h-full min-w-0 flex-1 items-end"
                    >
                        <span
                            className={`block w-full rounded-t-sm ${active === i ? 'bg-mochingo-rich-black' : 'bg-mochingo-rich-black/70'}`}
                            style={{ height: r.count ? `${Math.max(4, (r.count / max) * 100)}%` : 0 }}
                        />
                    </button>
                ))}
            </div>
            <div aria-hidden className="mt-1 flex justify-between text-xs text-mochingo-rich-black/55">
                {axis.map((a) => <span key={a}>{a}</span>)}
            </div>
            <table className="sr-only">
                <caption>{title}</caption>
                <tbody>{rows.filter((r) => r.count).map((r) => <tr key={r.key}><th scope="row">{r.label}</th><td>{r.count}</td></tr>)}</tbody>
            </table>
        </figure>
    );
}

export default function ScanCharts({ queryKey, load }: { queryKey: string; load: (days: number) => Promise<Analytics> }) {
    const [days, setDays] = useState(30);
    const query = useQuery({ queryKey: ['smart-analytics', queryKey, days], queryFn: () => load(days), staleTime: 0, retry: false });

    return (
        <section aria-label="Scan analytics" className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-black tracking-tight">Scan analytics</h2>
                <div className="flex gap-1.5">
                    {[7, 30, 90].map((d) => (
                        <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`${days === d ? btnDark : btnLine} !min-h-[40px] !px-4`}>
                            {d} days
                        </button>
                    ))}
                </div>
            </div>
            {query.isPending ? <Loading /> : query.isError ? <div className="mt-4"><ErrorNote>{errorText(query.error)}</ErrorNote></div> : (
                <div className="mt-5 space-y-8">
                    <p className="text-sm"><strong className="text-3xl font-black">{query.data.total_in_range}</strong> scans in the last {query.data.days} days. Times are India time.</p>
                    <Bars
                        title="Day by day"
                        rows={query.data.by_day.map((d) => ({ key: d.date, label: dayLabel(d.date), count: d.count }))}
                        axis={[dayLabel(query.data.by_day[0].date), dayLabel(query.data.by_day[query.data.by_day.length - 1].date)]}
                    />
                    <Bars
                        title="By time of day"
                        rows={query.data.by_hour.map((h) => ({ key: String(h.hour), label: `${hourLabel(h.hour)} to ${hourLabel((h.hour + 1) % 24)}`, count: h.count }))}
                        axis={['12 am', '6 am', '12 pm', '6 pm', '11 pm']}
                    />
                </div>
            )}
        </section>
    );
}
