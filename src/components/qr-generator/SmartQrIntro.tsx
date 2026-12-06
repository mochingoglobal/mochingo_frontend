import Link from 'next/link';
import { ArrowDown, ArrowRight, BarChart3, QrCode, RefreshCw, ShieldCheck } from 'lucide-react';
import SmartQrDemo from '@/components/smart-qr/SmartQrDemo';
import StaticQr, { buildQrMatrix } from '@/components/site/StaticQr';

// Decorative outline QR (not meant to scan): a visual echo of the "Smart QR" idea.
const GHOST = buildQrMatrix('https://mochingo.com/smart-qr');

const BENEFITS = [
    {
        icon: RefreshCw,
        title: 'Change where it points',
        text: 'Update your link whenever you need to. The QR code you printed keeps working, with no reprinting.',
    },
    {
        icon: BarChart3,
        title: 'See your scans',
        text: 'With scan count or analytics, see how many times your code is scanned and, with analytics, when.',
    },
    {
        icon: ShieldCheck,
        title: 'Stay in control',
        text: 'One code on your menu, card or shop window, always sending people to the right place.',
    },
];

const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

/** The Smart QR tab: what it is, a free try-it demo, then the way to the plans. No pricing here. */
export default function SmartQrIntro({ onBack }: { onBack: () => void }) {
    return (
        <div className="space-y-6">
            <section aria-labelledby="smart-title" className="overflow-hidden rounded-[28px] bg-mochingo-rich-black text-mochingo-warm-oat">
                <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.5fr_1fr]">
                    <div>
                        <h2 id="smart-title" className="text-3xl font-black leading-[1.05] tracking-tighter sm:text-5xl">
                            Smart QR: one code, always up to date
                        </h2>
                        <p className="mt-4 max-w-xl text-base leading-relaxed text-mochingo-warm-oat/70 sm:text-lg">
                            A QR code you can change after it is printed. Try it here first, then get your own.
                        </p>
                        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => document.getElementById('try-smart-qr')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                                className={`inline-flex h-14 items-center justify-center gap-3 rounded-full bg-mochingo-warm-oat px-8 text-sm font-bold text-mochingo-rich-black transition-opacity hover:opacity-90 focus-visible:outline-mochingo-warm-oat ${ring}`}
                            >
                                Try it free <ArrowDown size={16} aria-hidden />
                            </button>
                            <Link
                                href="/smart-qr"
                                className={`inline-flex h-14 items-center justify-center gap-3 rounded-full border border-mochingo-warm-oat/35 px-8 text-sm font-bold transition-colors hover:border-mochingo-warm-oat focus-visible:outline-mochingo-warm-oat ${ring}`}
                            >
                                Get started <ArrowRight size={16} aria-hidden />
                            </Link>
                        </div>
                    </div>
                    <div className="hidden justify-center lg:flex" aria-hidden>
                        <StaticQr matrix={GHOST} variant="ghost" className="h-auto w-full max-w-[220px] text-mochingo-warm-oat/30" />
                    </div>
                </div>
            </section>

            <SmartQrDemo />

            <section aria-label="Why use a Smart QR" className="rounded-[28px] bg-mochingo-rich-black p-6 text-mochingo-warm-oat sm:p-10">
                <ul className="grid gap-7 md:grid-cols-3">
                    {BENEFITS.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="flex gap-4 md:block">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-mochingo-warm-oat/25" aria-hidden>
                                <Icon size={18} />
                            </span>
                            <div className="md:mt-4">
                                <h3 className="text-base font-bold">{title}</h3>
                                <p className="mt-1 text-sm leading-relaxed text-mochingo-warm-oat/65">{text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
                <div className="mt-8 flex flex-col gap-3 border-t border-mochingo-warm-oat/15 pt-6 sm:flex-row sm:items-center">
                    <Link
                        href="/smart-qr"
                        className={`inline-flex h-14 items-center justify-center gap-3 rounded-full bg-mochingo-warm-oat px-8 text-sm font-bold text-mochingo-rich-black transition-opacity hover:opacity-90 focus-visible:outline-mochingo-warm-oat ${ring}`}
                    >
                        See Smart QR plans <ArrowRight size={16} aria-hidden />
                    </Link>
                    <button type="button" onClick={onBack} className="inline-flex min-h-[44px] items-center justify-center gap-2 px-3 text-sm font-semibold text-mochingo-warm-oat/70 underline underline-offset-4 hover:text-mochingo-warm-oat">
                        <QrCode size={16} aria-hidden /> Make a free Link QR instead
                    </button>
                </div>
            </section>
        </div>
    );
}
