import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Briefcase, Clock, Nfc, QrCode, Sparkles, SmartphoneNfc } from 'lucide-react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import HeroBackground from '@/components/site/HeroBackground';
import ScrollLink from '@/components/site/ScrollLink';

const BENEFITS = [
    { icon: Sparkles, title: 'Premium Quality', text: 'Thoughtfully crafted products built to last.' },
    { icon: SmartphoneNfc, title: 'Easy to Use', text: 'Simple ways to connect, share and interact.' },
    { icon: Briefcase, title: 'Designed for Business', text: 'Smart solutions that make business interactions easier.' },
];

type Product = {
    name: string;
    text: string;
    href: string;
    /** Local image, or null to draw the NFC card illustration. */
    image: string | null;
    alt: string;
    /** Tailwind classes controlling the card's grid span on large screens. */
    span: string;
    ratio: string;
    position?: string;
};

// Explore links point at existing sections of this page: there are no per-product pages yet.
const PRODUCTS: Product[] = [
    {
        name: 'NFC Business Cards',
        text: 'Share your details with a single tap. Your business card, made smarter.',
        href: '#about',
        image: null,
        alt: '',
        span: 'lg:col-span-3',
        ratio: 'aspect-[5/4]',
    },
    {
        name: 'Smart QR Products',
        text: 'Scan-ready products that take customers straight to your page, review link or profile.',
        href: '#qr-solutions',
        image: '/images/products/product-3.png',
        alt: 'Mochingo Review Us QR card on a wooden stand',
        span: 'lg:col-span-3',
        ratio: 'aspect-[5/4]',
        position: 'object-[50%_35%]',
    },
    {
        name: 'Custom NFC Cards',
        text: 'Tap or scan. Branded cards for reviews, social profiles and more.',
        href: '#about',
        image: '/images/products/product-1.png',
        alt: 'Mochingo NFC and QR Google review card on a wooden stand',
        span: 'lg:col-span-2',
        ratio: 'aspect-[3/4]',
    },
    {
        name: 'QR Display Stands',
        text: 'Counter-ready stands that make it effortless for customers to reach you.',
        href: '#qr-solutions',
        image: '/images/products/product-5.png',
        alt: 'Mochingo WhatsApp QR display stand',
        span: 'lg:col-span-2',
        ratio: 'aspect-[3/4]',
    },
    {
        name: 'Custom Stickers and Branding',
        text: 'Your brand, your colours — designed around the way your business works.',
        href: '#about',
        image: '/images/products/product-2.jpg',
        alt: 'Mochingo custom branded Google and Instagram QR card',
        span: 'lg:col-span-2',
        ratio: 'aspect-[3/4]',
    },
];

function NfcCardIllustration() {
    return (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#E4DCD1] to-[#D8D1C8]">
            <div className="relative aspect-[1.586] w-[62%] rotate-[-4deg] rounded-2xl bg-mochingo-rich-black p-5 shadow-[0_24px_50px_-18px_rgba(0,0,0,0.55)] transition-transform duration-500 group-hover:rotate-[-1deg] group-hover:scale-[1.03]">
                <div className="relative h-8 w-8">
                    <Image src="/images/brand/mochingo-monogram-white.svg" alt="" fill className="object-contain" />
                </div>
                <Nfc className="absolute right-5 top-5 h-6 w-6 text-mochingo-warm-oat/70" aria-hidden />
                <span className="absolute bottom-5 left-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-mochingo-warm-oat/60">
                    Tap to connect
                </span>
            </div>
        </div>
    );
}

export default function Home() {
    return (
        <div className="bg-mochingo-warm-oat text-mochingo-rich-black selection:bg-mochingo-rich-black selection:text-mochingo-warm-oat font-sans">
            <SiteHeader />

            <main>
                {/* ── Hero ─────────────────────────────────────────────── */}
                {/* Pulled up behind the transparent header (-mt = header height) so the pattern runs edge to edge. */}
                <section className="relative isolate -mt-16 overflow-hidden md:-mt-20">
                    <HeroBackground />
                    <div className="mx-auto max-w-7xl px-5 pb-16 pt-28 sm:px-8 sm:pb-24 sm:pt-36 lg:px-12 lg:pb-32 lg:pt-44">
                        <div className="max-w-3xl">
                            <p className="mg-fade-up inline-flex items-center gap-2 rounded-full border border-mochingo-rich-black/10 bg-white/55 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-mochingo-rich-black/70 backdrop-blur">
                                <span className="h-1.5 w-1.5 rounded-full bg-mochingo-rich-black" aria-hidden />
                                Smart Connections
                            </p>
                            <h1
                                className="mg-fade-up mt-6 font-black leading-[0.98] tracking-tighter"
                                style={{ fontSize: 'clamp(40px, 11.5vw, 88px)', animationDelay: '80ms' }}
                            >
                                <span className="block">Smart Products.</span>
                                <span className="block text-mochingo-rich-black/50">Smarter Connections.</span>
                            </h1>
                            <p
                                className="mg-fade-up mt-6 max-w-xl text-base font-medium leading-relaxed text-mochingo-rich-black/70 sm:text-lg"
                                style={{ animationDelay: '160ms' }}
                            >
                                Discover thoughtfully crafted NFC and QR solutions that connect your business with the
                                digital world. Designed with precision, built for everyday impact.
                            </p>
                            <div
                                className="mg-fade-up mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
                                style={{ animationDelay: '240ms' }}
                            >
                                <ScrollLink
                                    targetId="products"
                                    className="group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-mochingo-rich-black px-8 text-sm font-bold tracking-wide text-mochingo-warm-oat shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)] transition-all hover:bg-mochingo-rich-black/90 active:scale-[0.98] sm:w-auto"
                                >
                                    Explore Products
                                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                                </ScrollLink>
                                <Link
                                    href="/qr-generator"
                                    className="group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full border border-mochingo-rich-black/25 bg-white/40 px-8 text-sm font-bold tracking-wide backdrop-blur transition-all hover:border-mochingo-rich-black hover:bg-mochingo-rich-black hover:text-mochingo-warm-oat active:scale-[0.98] sm:w-auto"
                                >
                                    <QrCode size={16} />
                                    Create Free QR
                                </Link>
                            </div>
                            <ul
                                className="mg-fade-up mt-10 flex flex-wrap gap-2 text-xs font-semibold text-mochingo-rich-black/65"
                                style={{ animationDelay: '320ms' }}
                                aria-label="What we make"
                            >
                                {['NFC Cards', 'Smart QR', 'Custom Branding', 'Free QR Generator'].map((t) => (
                                    <li key={t} className="rounded-full border border-mochingo-rich-black/10 bg-white/45 px-3.5 py-1.5 backdrop-blur">
                                        {t}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                {/* ── Brand benefits ───────────────────────────────────── */}
                <section className="relative z-10 border-y border-mochingo-oat-line bg-mochingo-warm-oat">
                    <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 md:grid-cols-3 md:gap-10 md:px-12">
                        {BENEFITS.map(({ icon: Icon, title, text }) => (
                            <div key={title} className="flex items-start gap-4">
                                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-mochingo-rich-black/55" aria-hidden />
                                <div>
                                    <p className="text-sm font-bold">{title}</p>
                                    <p className="mt-1 text-sm text-mochingo-rich-black/60">{text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── Products ─────────────────────────────────────────── */}
                <section id="products" className="scroll-mt-20 px-6 py-24 md:px-12 md:py-32">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
                            <div>
                                <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-mochingo-rich-black/50">
                                    Our Products
                                </p>
                                <h2 className="text-4xl font-black leading-[1.02] tracking-tighter md:text-6xl">
                                    Solutions Made for
                                    <br />
                                    Smarter Connections.
                                </h2>
                            </div>
                            <p className="max-w-md text-base leading-relaxed text-mochingo-rich-black/65 md:justify-self-end md:text-lg">
                                Explore our collection of smart products designed to make everyday business interactions
                                simpler.
                            </p>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
                            {PRODUCTS.map((p) => (
                                <article key={p.name} className={`group flex flex-col ${p.span}`}>
                                    <Link
                                        href={p.href}
                                        className={`relative block overflow-hidden rounded-3xl bg-[#E4DCD1] ${p.ratio}`}
                                        aria-label={`Explore ${p.name}`}
                                    >
                                        {p.image ? (
                                            <Image
                                                src={p.image}
                                                alt={p.alt}
                                                fill
                                                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                                className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${p.position ?? ''}`}
                                            />
                                        ) : (
                                            <NfcCardIllustration />
                                        )}
                                    </Link>
                                    <div className="mt-5 flex items-start justify-between gap-4">
                                        <div>
                                            <h3 className="text-xl font-bold tracking-tight">{p.name}</h3>
                                            <p className="mt-2 max-w-sm text-sm leading-relaxed text-mochingo-rich-black/60">
                                                {p.text}
                                            </p>
                                        </div>
                                        <Link
                                            href={p.href}
                                            className="mt-1 inline-flex shrink-0 items-center gap-1 text-sm font-bold underline-offset-4 hover:underline"
                                        >
                                            Explore <ArrowUpRight size={15} />
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── QR solutions ─────────────────────────────────────── */}
                <section
                    id="qr-solutions"
                    className="scroll-mt-20 bg-mochingo-rich-black px-6 py-24 text-mochingo-warm-oat md:px-12 md:py-32"
                >
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 max-w-2xl">
                            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-mochingo-warm-oat/50">
                                QR Solutions
                            </p>
                            <h2 className="text-4xl font-black leading-[1.02] tracking-tighter md:text-6xl">
                                Two ways to put a QR code to work.
                            </h2>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            {/* Option A — available now */}
                            <div className="flex flex-col rounded-3xl bg-mochingo-warm-oat p-8 text-mochingo-rich-black md:p-10">
                                <span className="mb-8 inline-flex w-fit items-center gap-2 rounded-full bg-mochingo-rich-black px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-mochingo-warm-oat">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
                                    Available now
                                </span>
                                <h3 className="text-3xl font-black tracking-tight md:text-4xl">Create Your QR. It&apos;s Free.</h3>
                                <p className="mt-4 max-w-md text-base leading-relaxed text-mochingo-rich-black/70">
                                    Generate custom QR codes instantly. Add your link, personalize the design and
                                    download your QR code in seconds.
                                </p>
                                <p className="mt-4 max-w-md text-sm leading-relaxed text-mochingo-rich-black/55">
                                    These are static QR codes: they encode your link directly and never expire. Sign in
                                    with Google to generate.
                                </p>
                                <div className="mt-10">
                                    <Link
                                        href="/qr-generator"
                                        className="group inline-flex items-center gap-3 rounded-full bg-mochingo-rich-black px-7 py-3.5 text-sm font-bold tracking-wide text-mochingo-warm-oat transition-colors hover:bg-mochingo-rich-black/85"
                                    >
                                        Generate Free QR
                                        <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                                    </Link>
                                </div>
                            </div>

                            {/* Option B — coming soon (visual only, no functionality) */}
                            <div className="flex flex-col rounded-3xl border border-mochingo-warm-oat/20 p-8 md:p-10">
                                <span className="mb-8 inline-flex w-fit items-center gap-2 rounded-full border border-mochingo-warm-oat/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-mochingo-warm-oat/80">
                                    <Clock size={12} aria-hidden />
                                    Coming Soon
                                </span>
                                <h3 className="text-3xl font-black tracking-tight md:text-4xl">Your QR. Your Control.</h3>
                                <p className="mt-4 max-w-md text-base leading-relaxed text-mochingo-warm-oat/70">
                                    Create dynamic QR codes and change their destination whenever your business needs to
                                    evolve.
                                </p>
                                <div className="mt-auto pt-10">
                                    <button
                                        type="button"
                                        disabled
                                        aria-disabled="true"
                                        className="inline-flex cursor-not-allowed items-center gap-3 rounded-full border border-mochingo-warm-oat/25 px-7 py-3.5 text-sm font-bold tracking-wide text-mochingo-warm-oat/50"
                                    >
                                        Coming Soon
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── About ────────────────────────────────────────────── */}
                <section id="about" className="scroll-mt-20 px-6 py-24 md:px-12 md:py-32">
                    <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[1fr_1fr] lg:gap-24">
                        <div>
                            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-mochingo-rich-black/50">
                                About Mochingo
                            </p>
                            <h2 className="text-4xl font-black leading-[1.02] tracking-tighter md:text-6xl">
                                Thoughtful design.
                                <br />
                                Real impact.
                            </h2>
                            <div className="my-8 h-px w-16 bg-mochingo-rich-black/25" />
                            <p className="max-w-md text-lg leading-relaxed text-mochingo-rich-black/65">
                                We use a contemporary approach that balances simplicity with strong visual presence,
                                aligning with our brand&apos;s minimal and modern identity.
                            </p>
                        </div>
                        <ul className="divide-y divide-mochingo-oat-line border-y border-mochingo-oat-line self-center">
                            {[
                                ['NFC Cards', 'Tap-to-connect cards and business cards.'],
                                ['Smart & Custom QR Products', 'QR products made around your business.'],
                                ['Digital Business Solutions', 'Simple tools that connect physical and digital.'],
                                ['Custom Business Branding', 'Products designed in your brand’s look and feel.'],
                                ['Dynamic QR Solutions', 'Editable QR destinations, coming soon.'],
                            ].map(([title, text], i) => (
                                <li key={title} className="flex items-baseline gap-5 py-5">
                                    <span className="w-6 text-xs font-bold tabular-nums text-mochingo-rich-black/35">
                                        {String(i + 1).padStart(2, '0')}
                                    </span>
                                    <div>
                                        <p className="text-lg font-bold tracking-tight">{title}</p>
                                        <p className="mt-1 text-sm text-mochingo-rich-black/60">{text}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </main>

            <SiteFooter />
        </div>
    );
}
