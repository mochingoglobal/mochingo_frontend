import Image from 'next/image';
import Link from 'next/link';

const EXPLORE = [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/#products' },
    { label: 'QR Generator', href: '/qr-generator' },
    { label: 'About', href: '/#about' },
];

const PRODUCTS = [
    'NFC Business Cards',
    'Smart QR Products',
    'Custom NFC Cards',
    'QR Display Stands',
    'Custom Stickers & Branding',
];

/*
 * No contact details or social-media URLs are published here on purpose:
 * none exist as company-level constants in this project. Add them here when confirmed.
 */
export default function SiteFooter() {
    return (
        <footer className="bg-mochingo-rich-black text-mochingo-warm-oat">
            <div className="mx-auto max-w-7xl px-6 md:px-12 py-16 md:py-20">
                <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
                    <div>
                        <div className="relative h-8 w-36 mb-6">
                            <Image
                                src="/images/brand/mochingo-primary-warm-oat.svg"
                                alt="Mochingo"
                                fill
                                className="object-contain object-left"
                            />
                        </div>
                        <p className="max-w-sm text-sm leading-relaxed text-mochingo-warm-oat/65">
                            Smart NFC and QR products that connect your business with the digital world. Designed with
                            care, made with precision.
                        </p>
                    </div>

                    <nav aria-label="Footer navigation">
                        <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-mochingo-warm-oat/50 mb-5">
                            Explore
                        </h2>
                        <ul className="space-y-3 text-sm font-medium">
                            {EXPLORE.map((l) => (
                                <li key={l.label}>
                                    <Link href={l.href} className="hover:text-white transition-colors">
                                        {l.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-mochingo-warm-oat/50 mb-5">
                            Products
                        </h2>
                        <ul className="space-y-3 text-sm font-medium text-mochingo-warm-oat/80">
                            {PRODUCTS.map((p) => (
                                <li key={p}>
                                    <Link href="/#products" className="hover:text-white transition-colors">
                                        {p}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="mt-14 flex flex-col gap-3 border-t border-mochingo-warm-oat/15 pt-8 text-xs text-mochingo-warm-oat/50 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        {/* Preserved from the previous footer: the monogram has always linked to the admin portal. */}
                        <Link href="/portal-x" aria-label="Mochingo" className="relative block h-6 w-6 opacity-70 hover:opacity-100 transition-opacity">
                            <Image
                                src="/images/brand/mochingo-monogram-warm-oat.svg"
                                alt=""
                                fill
                                className="object-contain"
                            />
                        </Link>
                        <p>© {new Date().getFullYear()} Mochingo. All rights reserved.</p>
                    </div>
                    <p className="tracking-[0.14em] uppercase">Same brand. Brighter tomorrow.</p>
                </div>
            </div>
        </footer>
    );
}
