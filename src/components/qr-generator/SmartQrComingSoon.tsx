import { BarChart3, QrCode, RefreshCw, ShieldCheck } from 'lucide-react';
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
        text: 'Find out how many people scan your code and when, so you know what is working.',
    },
    {
        icon: ShieldCheck,
        title: 'Stay in control',
        text: 'One code on your menu, card or shop window, always sending people to the right place.',
    },
];

/** The Smart QR tab: explains what is coming. It does not create anything and shows no pricing. */
export default function SmartQrComingSoon({ onBack }: { onBack: () => void }) {
    return (
        <section aria-labelledby="smart-title" className="overflow-hidden rounded-[28px] bg-mochingo-rich-black text-mochingo-warm-oat">
            <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:gap-14 lg:p-14">
                <div>
                    <p className="inline-flex items-center gap-2 rounded-full border border-mochingo-warm-oat/30 px-3.5 py-1.5 text-xs font-bold text-mochingo-warm-oat/85">
                        <span className="h-1.5 w-1.5 rounded-full bg-mochingo-warm-oat" aria-hidden />
                        Coming soon
                    </p>
                    <h2 id="smart-title" className="mt-6 text-3xl font-black leading-[1.05] tracking-tighter sm:text-5xl">
                        Smart QR: one code, always up to date
                    </h2>
                    <p className="mt-5 max-w-xl text-base leading-relaxed text-mochingo-warm-oat/70 sm:text-lg">
                        We are building a QR code you can change after it is printed, with scan tracking built in. It
                        is not available yet.
                    </p>

                    <ul className="mt-9 space-y-6">
                        {BENEFITS.map(({ icon: Icon, title, text }) => (
                            <li key={title} className="flex gap-4">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-mochingo-warm-oat/25" aria-hidden>
                                    <Icon size={18} />
                                </span>
                                <div>
                                    <h3 className="text-base font-bold">{title}</h3>
                                    <p className="mt-1 max-w-md text-sm leading-relaxed text-mochingo-warm-oat/65">{text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <button
                            type="button"
                            onClick={onBack}
                            className="inline-flex h-14 items-center justify-center gap-3 rounded-full bg-mochingo-warm-oat px-8 text-sm font-bold text-mochingo-rich-black transition-colors hover:bg-mochingo-warm-oat/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-warm-oat"
                        >
                            <QrCode size={16} aria-hidden />
                            Make a Link QR now
                        </button>
                        <p className="text-sm text-mochingo-warm-oat/55">Link QR is free and ready to use today.</p>
                    </div>
                </div>

                <div className="flex items-center justify-center" aria-hidden>
                    <StaticQr matrix={GHOST} variant="ghost" className="h-auto w-full max-w-[320px] text-mochingo-warm-oat/30" />
                </div>
            </div>
        </section>
    );
}
