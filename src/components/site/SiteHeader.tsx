'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import UserLoginButton from '@/components/UserLoginButton';

const NAV = [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/#products' },
    { label: 'QR Generator', href: '/qr-generator' },
    // There is no standalone About page, so About points to the brand section on the homepage.
    { label: 'About', href: '/#about' },
] as const;

export default function SiteHeader() {
    const pathname = usePathname();
    const [scrolled, setScrolled] = useState(false);
    // The menu is "open" only for the page it was opened on, so navigating closes it without an effect.
    const [openAt, setOpenAt] = useState<string | null>(null);
    const open = openAt === pathname;
    const setOpen = (next: boolean) => setOpenAt(next ? pathname : null);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const isActive = (href: string) =>
        href === '/' ? pathname === '/' : href === '/qr-generator' ? pathname.startsWith('/qr-generator') : false;

    // Same-page anchors scroll smoothly instead of jumping.
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
        setOpen(false);
        if (pathname !== '/') return;
        if (href === '/') {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        if (href.startsWith('/#')) {
            const el = document.getElementById(href.slice(2));
            if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                history.replaceState(null, '', href.slice(1));
            }
        }
    };

    return (
        <header
            className={`sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 border-b ${
                scrolled || open
                    ? 'bg-mochingo-warm-oat/90 backdrop-blur-md border-mochingo-oat-line'
                    : 'bg-transparent border-transparent'
            }`}
        >
            <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between px-6 md:px-12">
                <Link href="/" aria-label="Mochingo home" className="relative block h-7 w-28 md:h-8 md:w-36">
                    <Image
                        src="/images/brand/mochingo-primary-black.svg"
                        alt="Mochingo"
                        fill
                        preload
                        className="object-contain object-left"
                    />
                </Link>

                <nav className="hidden lg:flex items-center gap-10 text-sm font-semibold" aria-label="Primary">
                    {NAV.map((item) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            onClick={(e) => handleClick(e, item.href)}
                            aria-current={isActive(item.href) ? 'page' : undefined}
                            className={`relative py-1 transition-opacity hover:opacity-60 after:absolute after:left-0 after:-bottom-0.5 after:h-px after:bg-mochingo-rich-black after:transition-all after:duration-300 ${
                                isActive(item.href) ? 'after:w-full' : 'after:w-0'
                            }`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="flex items-center gap-2">
                    <Link
                        href="/get-a-store"
                        className="hidden sm:inline-flex h-10 items-center rounded-full bg-mochingo-rich-black px-5 text-sm font-semibold text-mochingo-warm-oat transition-opacity hover:opacity-85"
                    >
                        Create Store
                    </Link>
                    <UserLoginButton />
                    <button
                        type="button"
                        className="lg:hidden p-2 rounded-full hover:bg-mochingo-rich-black/5 transition-colors"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        aria-expanded={open}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>
            </div>

            {open && (
                <nav className="lg:hidden border-t border-mochingo-oat-line px-6 pb-6 pt-2" aria-label="Mobile">
                    <Link
                        href="/get-a-store"
                        onClick={() => setOpen(false)}
                        className="mb-2 mt-3 flex h-12 items-center justify-center rounded-full bg-mochingo-rich-black text-base font-semibold text-mochingo-warm-oat sm:hidden"
                    >
                        Create Store
                    </Link>
                    <ul className="flex flex-col">
                        {NAV.map((item) => (
                            <li key={item.label} className="border-b border-mochingo-oat-line/60 last:border-0">
                                <Link
                                    href={item.href}
                                    onClick={(e) => handleClick(e, item.href)}
                                    className="block py-4 text-base font-semibold"
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}
        </header>
    );
}
