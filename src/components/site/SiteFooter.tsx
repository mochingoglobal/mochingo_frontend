import Image from 'next/image';
import Link from 'next/link';

const EXPLORE = [
    { label: 'Home', href: '/' },
    { label: 'What we make', href: '/#products' },
    { label: 'Free QR generator', href: '/qr-generator' },
    { label: 'About', href: '/#about' },
];

const PRODUCTS = [
    'NFC business cards',
    'Smart QR products',
    'Custom NFC cards',
    'QR display stands',
    'Custom stickers and branding',
];

/*
 * No contact details or social-media URLs are published here on purpose:
 * none exist as company-level constants in this project. Add them here when confirmed.
 */
export default function SiteFooter() {
    return (
        <footer className="relative isolate overflow-hidden bg-mochingo-rich-black text-mochingo-warm-oat">
            {/* Dot grid, fading toward the top */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(rgba(242,237,231,0.14)_1px,transparent_1.4px)] [background-size:22px_22px] [mask-image:linear-gradient(to_top,black,transparent_85%)] [-webkit-mask-image:linear-gradient(to_top,black,transparent_85%)]"
            />
            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24 lg:px-12">
                <p
                    className="max-w-3xl font-black leading-[0.98] tracking-tighter"
                    style={{ fontSize: 'clamp(34px, 7.5vw, 72px)' }}
                >
                    Same brand.
                    <br />
                    Brighter tomorrow.
                </p>

                <div className="mt-14 grid gap-10 border-t border-mochingo-warm-oat/15 pt-10 sm:grid-cols-2 md:mt-20 md:grid-cols-[1.4fr_1fr_1fr]">
                    <div className="sm:col-span-2 md:col-span-1">
                        <div className="relative mb-5 h-8 w-36">
                            <Image
                                src="/images/brand/mochingo-primary-warm-oat.svg"
                                alt="Mochingo"
                                fill
                                className="object-contain object-left"
                            />
                        </div>
                        <p className="max-w-sm text-sm leading-relaxed text-mochingo-warm-oat/60">
                            Smart NFC and QR products that connect your business with the digital world.
                        </p>
                    </div>

                    <nav aria-label="Footer navigation">
                        <h2 className="mb-4 text-sm font-bold text-mochingo-warm-oat/50">Explore</h2>
                        <ul className="space-y-3 text-sm font-medium">
                            {EXPLORE.map((l) => (
                                <li key={l.label}>
                                    <Link href={l.href} className="transition-colors hover:text-white">
                                        {l.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div>
                        <h2 className="mb-4 text-sm font-bold text-mochingo-warm-oat/50">What we make</h2>
                        <ul className="space-y-3 text-sm font-medium text-mochingo-warm-oat/80">
                            {PRODUCTS.map((p) => (
                                <li key={p}>
                                    <Link href="/#products" className="transition-colors hover:text-white">
                                        {p}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="mt-14 flex items-center gap-3 border-t border-mochingo-warm-oat/15 pt-7 text-xs text-mochingo-warm-oat/50">
                    {/* Preserved from the previous footer: the monogram has always linked to the admin portal. */}
                    <Link href="/portal-x" aria-label="Mochingo" className="relative block h-6 w-6 opacity-70 transition-opacity hover:opacity-100">
                        <Image src="/images/brand/mochingo-monogram-warm-oat.svg" alt="" fill className="object-contain" />
                    </Link>
                    <p>© {new Date().getFullYear()} Mochingo. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
