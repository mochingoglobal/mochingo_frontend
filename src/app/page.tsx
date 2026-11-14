import Link from 'next/link';
import { ArrowRight, Clock, CreditCard, Nfc, Palette, QrCode, ScanLine } from 'lucide-react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import HeroBackground from '@/components/site/HeroBackground';
import ScrollLink from '@/components/site/ScrollLink';
import StaticQr, { buildQrMatrix } from '@/components/site/StaticQr';

// What the page's own QR code opens: the free generator on the live site.
const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.mochingo.com').replace(/\/+$/, '');
const GENERATOR_QR = buildQrMatrix(`${APP_URL}/qr-generator`);

const QUALITIES = [
    { title: 'Built to last', text: 'Thoughtfully crafted products that keep working.' },
    { title: 'Simple to use', text: 'One tap or scan to connect, share and interact.' },
    { title: 'Made for business', text: 'Solutions that make everyday customer moments easier.' },
];

const MAKES = [
    { name: 'NFC business cards', text: 'Share your details with a single tap.', icon: Nfc },
    { name: 'Smart QR products', text: 'Scan to reach your review page, profile or chat.', icon: QrCode },
    { name: 'Custom NFC cards', text: 'Branded cards that open the page you choose.', icon: CreditCard },
    { name: 'QR display stands', text: 'Counter-ready stands that put your QR in front of customers.', icon: ScanLine },
    { name: 'Custom stickers and branding', text: 'Your look on everything customers touch.', icon: Palette },
];

const STEPS = [
    { title: 'Pick what you need', text: 'Choose NFC cards, QR display stands or custom branded products.' },
    { title: 'Set up your link', text: 'Point it at your Google review page, Instagram, WhatsApp or a digital card.' },
    { title: 'Customers tap or scan', text: 'They land straight on the page you chose. No app to install.' },
];

const buttonBase =
    'group inline-flex h-14 items-center justify-center gap-3 rounded-full px-8 text-sm font-bold tracking-wide transition-all active:scale-[0.98]';

export default function Home() {
    return (
        <div className="bg-mochingo-warm-oat text-mochingo-rich-black selection:bg-mochingo-rich-black selection:text-mochingo-warm-oat font-sans">
            <SiteHeader />

            <main>
                {/* ── Hero ─────────────────────────────────────────────── */}
                {/* Pulled up behind the transparent header (-mt = header height) so the pattern runs edge to edge. */}
                <section className="relative isolate -mt-16 overflow-hidden md:-mt-20">
                    <HeroBackground />
                    <div className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-8 sm:pb-14 sm:pt-36 lg:px-12 lg:pb-16 lg:pt-44">
                        <div className="max-w-4xl">
                            <h1
                                className="mg-fade-up font-black leading-[0.94] tracking-tighter"
                                style={{ fontSize: 'clamp(44px, 12.5vw, 112px)' }}
                            >
                                Smart products.
                                <br />
                                Smarter connections.
                            </h1>
                            <p
                                className="mg-fade-up mt-7 max-w-xl text-base font-medium leading-relaxed text-mochingo-rich-black/70 sm:text-lg"
                                style={{ animationDelay: '120ms' }}
                            >
                                NFC and QR products that connect your business with the digital world. Designed with
                                precision, built for everyday impact.
                            </p>
                            <div
                                className="mg-fade-up mt-9 flex flex-col gap-3 sm:flex-row"
                                style={{ animationDelay: '200ms' }}
                            >
                                <ScrollLink
                                    targetId="products"
                                    className={`${buttonBase} w-full bg-mochingo-rich-black text-mochingo-warm-oat shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)] hover:bg-mochingo-rich-black/90 sm:w-auto`}
                                >
                                    See what we make
                                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                                </ScrollLink>
                                <Link
                                    href="/qr-generator"
                                    className={`${buttonBase} w-full border border-mochingo-rich-black/25 bg-white/40 backdrop-blur hover:border-mochingo-rich-black hover:bg-mochingo-rich-black hover:text-mochingo-warm-oat sm:w-auto`}
                                >
                                    <QrCode size={16} />
                                    Create a free QR
                                </Link>
                            </div>
                        </div>

                        {/* Three quiet claims, set as plain columns separated by hairlines */}
                        <dl className="mt-16 grid gap-0 border-t border-mochingo-rich-black/15 sm:mt-24 sm:grid-cols-3">
                            {QUALITIES.map((q, i) => (
                                <div
                                    key={q.title}
                                    className={`py-5 sm:py-6 ${i > 0 ? 'border-t border-mochingo-rich-black/10 sm:border-l sm:border-t-0 sm:pl-8' : ''} ${i < 2 ? 'sm:pr-8' : ''}`}
                                >
                                    <dt className="text-base font-bold">{q.title}</dt>
                                    <dd className="mt-1 max-w-[30ch] text-sm leading-relaxed text-mochingo-rich-black/60">{q.text}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                {/* ── What we make: a typographic index, no product cards ── */}
                <section id="products" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-12 grid gap-5 md:mb-16 md:grid-cols-[1.2fr_1fr] md:items-end">
                            <h2 className="text-4xl font-black leading-[1] tracking-tighter sm:text-5xl md:text-6xl">
                                What we make
                            </h2>
                            <p className="max-w-md text-base leading-relaxed text-mochingo-rich-black/65 md:justify-self-end md:text-lg">
                                Smart products that make everyday business interactions simpler.
                            </p>
                        </div>

                        <ul className="border-b border-mochingo-rich-black/15">
                            {MAKES.map(({ name, text, icon: Icon }) => (
                                <li
                                    key={name}
                                    className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-t border-mochingo-rich-black/15 py-6 md:grid-cols-[1.3fr_1fr_auto] md:gap-x-10 md:py-9"
                                >
                                    <h3 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl lg:text-5xl">{name}</h3>
                                    <span
                                        aria-hidden
                                        className="flex h-12 w-12 items-center justify-center rounded-full border border-mochingo-rich-black/20 transition-colors duration-300 group-hover:border-mochingo-rich-black group-hover:bg-mochingo-rich-black group-hover:text-mochingo-warm-oat md:order-3 md:h-14 md:w-14"
                                    >
                                        <Icon size={20} />
                                    </span>
                                    <p className="col-span-2 max-w-md text-sm leading-relaxed text-mochingo-rich-black/60 sm:text-base md:order-2 md:col-span-1">
                                        {text}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* ── How it works: a real sequence, so it is numbered ───── */}
                <section className="border-t border-mochingo-rich-black/10 px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
                    <div className="mx-auto max-w-7xl">
                        <h2 className="mb-12 max-w-xl text-3xl font-black leading-[1.05] tracking-tighter sm:text-4xl md:text-5xl">
                            From first tap to your page in three steps
                        </h2>
                        <ol className="grid gap-10 md:grid-cols-3 md:gap-10">
                            {STEPS.map((s, i) => (
                                <li key={s.title} className="border-t-2 border-mochingo-rich-black pt-5">
                                    <span className="text-5xl font-black leading-none tracking-tighter text-mochingo-rich-black/20 tabular-nums">{i + 1}</span>
                                    <h3 className="mt-4 text-xl font-bold tracking-tight">{s.title}</h3>
                                    <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-mochingo-rich-black/65 sm:text-base">{s.text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* ── QR solutions ─────────────────────────────────────── */}
                <section id="qr-solutions" className="scroll-mt-20 bg-mochingo-rich-black px-5 py-20 text-mochingo-warm-oat sm:px-8 sm:py-28 lg:px-12">
                    <div className="mx-auto max-w-7xl">
                        <h2 className="mb-12 max-w-2xl text-4xl font-black leading-[1] tracking-tighter sm:text-5xl md:mb-16 md:text-6xl">
                            Two ways to put a QR code to work
                        </h2>

                        <div className="grid gap-5 lg:grid-cols-2">
                            {/* Free generator — available now */}
                            <article className="flex flex-col rounded-[28px] bg-mochingo-warm-oat p-7 text-mochingo-rich-black sm:p-10">
                                <p className="inline-flex w-fit items-center gap-2 rounded-full bg-mochingo-rich-black px-3.5 py-1.5 text-xs font-bold text-mochingo-warm-oat">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
                                    Available now
                                </p>
                                <h3 className="mt-8 text-3xl font-black leading-[1.05] tracking-tight sm:text-4xl">
                                    Make a QR code in a minute
                                </h3>
                                <p className="mt-4 max-w-md text-base leading-relaxed text-mochingo-rich-black/70">
                                    Paste a link, pick a style and download your code as PNG, JPEG or PDF. Sign in with
                                    Google to generate. The code points straight to your link and never expires.
                                </p>
                                <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-10">
                                    <Link
                                        href="/qr-generator"
                                        className={`${buttonBase} bg-mochingo-rich-black text-mochingo-warm-oat hover:bg-mochingo-rich-black/85`}
                                    >
                                        Generate a free QR
                                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                                    </Link>
                                    <figure className="text-center">
                                        <div className="rounded-2xl bg-white p-2.5 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.5)]">
                                            <StaticQr
                                                matrix={GENERATOR_QR}
                                                variant="solid"
                                                label="QR code that opens the Mochingo free QR generator"
                                                className="h-28 w-28 text-mochingo-rich-black sm:h-32 sm:w-32"
                                            />
                                        </div>
                                        <figcaption className="mt-2 text-xs text-mochingo-rich-black/55">Scan to try it</figcaption>
                                    </figure>
                                </div>
                            </article>

                            {/* Dynamic QR — coming soon (visual only) */}
                            <article className="flex flex-col rounded-[28px] border border-mochingo-warm-oat/20 p-7 sm:p-10">
                                <p className="inline-flex w-fit items-center gap-2 rounded-full border border-mochingo-warm-oat/30 px-3.5 py-1.5 text-xs font-bold text-mochingo-warm-oat/80">
                                    <Clock size={12} aria-hidden />
                                    Coming soon
                                </p>
                                <h3 className="mt-8 text-3xl font-black leading-[1.05] tracking-tight sm:text-4xl">
                                    Change where a QR points, any time
                                </h3>
                                <p className="mt-4 max-w-md text-base leading-relaxed text-mochingo-warm-oat/65">
                                    Smart QR codes let you update the destination after you have printed the code, and
                                    see how many people scan it, so your QR keeps up as your business changes.
                                </p>
                                <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-10">
                                    <button
                                        type="button"
                                        disabled
                                        aria-disabled="true"
                                        className={`${buttonBase} cursor-not-allowed border border-mochingo-warm-oat/25 text-mochingo-warm-oat/50`}
                                    >
                                        Coming soon
                                    </button>
                                    <StaticQr matrix={GENERATOR_QR} variant="ghost" className="h-28 w-28 text-mochingo-warm-oat/35 sm:h-32 sm:w-32" />
                                </div>
                            </article>
                        </div>
                    </div>
                </section>

                {/* ── About ────────────────────────────────────────────── */}
                <section id="about" className="relative isolate scroll-mt-20 overflow-hidden px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(rgba(0,0,0,0.14)_1px,transparent_1.4px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_80%_at_50%_50%,black,transparent_75%)] [-webkit-mask-image:radial-gradient(ellipse_70%_80%_at_50%_50%,black,transparent_75%)]"
                    />
                    <div className="mx-auto max-w-5xl text-center">
                        <h2
                            className="font-black leading-[0.98] tracking-tighter"
                            style={{ fontSize: 'clamp(40px, 9.5vw, 96px)' }}
                        >
                            Thoughtful design.
                            <br />
                            Real impact.
                        </h2>
                        <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-mochingo-rich-black/65 sm:text-lg">
                            We use a contemporary approach that balances simplicity with strong visual presence, in
                            line with our minimal, modern identity.
                        </p>
                        <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                            <Link
                                href="/qr-generator"
                                className={`${buttonBase} bg-mochingo-rich-black text-mochingo-warm-oat shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)] hover:bg-mochingo-rich-black/90`}
                            >
                                <QrCode size={16} />
                                Create a free QR
                            </Link>
                            <ScrollLink
                                targetId="products"
                                className={`${buttonBase} border border-mochingo-rich-black/25 hover:border-mochingo-rich-black`}
                            >
                                See what we make
                            </ScrollLink>
                        </div>
                    </div>
                </section>
            </main>

            <SiteFooter />
        </div>
    );
}
