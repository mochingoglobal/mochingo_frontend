'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { GoogleLogin } from '@react-oauth/google';
import { BarChart3, Check, ChevronDown, LayoutGrid, Loader2, LogOut, QrCode, Store, User, X, Zap } from 'lucide-react';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';

const subscribeNothing = () => () => {};

const MENU = [
    { href: '/profile?tab=qr-codes', icon: QrCode, title: 'My QR codes', text: 'Your codes, plans and downloads' },
    { href: '/profile?tab=analytics', icon: BarChart3, title: 'Scan analytics', text: 'See how often codes are scanned' },
    { href: '/profile', icon: LayoutGrid, title: 'My dashboard', text: 'Your assigned QR codes' },
    { href: '/manage', icon: Store, title: 'My store', text: 'Update your shop catalog' },
    { href: '/smart-qr', icon: Zap, title: 'Smart QR plans', text: 'Buy or add more QR codes' },
] as const;

const initialOf = (name?: string, email?: string) => (name?.trim()?.[0] || email?.trim()?.[0] || '?').toUpperCase();

export default function UserLoginButton() {
    const { isAuthenticated, user, login, logout } = useConsumerAuthStore();
    const router = useRouter();
    const ready = useSyncExternalStore(subscribeNothing, () => true, () => false);
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [signInOpen, setSignInOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const menuId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    // The menu closes on Escape or a click outside it.
    useEffect(() => {
        if (!menuOpen) return;
        const onDown = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setMenuOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMenuOpen(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [menuOpen]);

    const handleGoogleSuccess = async (credential?: string) => {
        if (!credential) {
            setError('Google did not return a sign-in. Please try again.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const res = await api.post('/consumer/auth/google', { credential });
            const { user: userData, token } = res.data.data;
            login(userData, token);
            setSignInOpen(false);
            router.push('/profile');
        } catch {
            setError('We could not sign you in. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    if (!ready) return null; // Wait for the browser, so the server and browser render the same thing.

    if (busy && !signInOpen) {
        return <Loader2 className="animate-spin text-mochingo-rich-black/60" size={24} aria-label="Signing you in" />;
    }

    if (isAuthenticated && user) {
        return (
            <div className="relative" ref={rootRef}>
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-controls={menuId}
                    aria-label="Account menu"
                    className="flex h-11 items-center gap-1.5 rounded-full border border-mochingo-rich-black/15 bg-white/60 py-1 pl-1 pr-2.5 transition-colors hover:border-mochingo-rich-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black"
                >
                    <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-mochingo-rich-black text-sm font-black text-mochingo-warm-oat">
                        {user.profile_picture ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={user.profile_picture} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                        ) : (
                            initialOf(user.name, user.email)
                        )}
                    </span>
                    <ChevronDown size={16} aria-hidden className={`text-mochingo-rich-black/60 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>

                {menuOpen && (
                    <div
                        id={menuId}
                        role="menu"
                        aria-label="Account"
                        className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-mochingo-rich-black/15 bg-mochingo-warm-oat text-mochingo-rich-black shadow-[0_18px_50px_-12px_rgba(0,0,0,0.35)]"
                    >
                        <div className="flex items-center gap-3 bg-mochingo-rich-black px-4 py-4 text-mochingo-warm-oat">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mochingo-warm-oat text-base font-black text-mochingo-rich-black">
                                {user.profile_picture ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={user.profile_picture} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                                ) : (
                                    initialOf(user.name, user.email)
                                )}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-black">{user.name}</span>
                                <span className="block truncate text-xs text-mochingo-warm-oat/65">{user.email}</span>
                            </span>
                        </div>

                        <div className="p-2">
                            {MENU.map(({ href, icon: Icon, title, text }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    role="menuitem"
                                    onClick={() => setMenuOpen(false)}
                                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-mochingo-rich-black/[0.06] focus-visible:bg-mochingo-rich-black/[0.06] focus-visible:outline-none"
                                >
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-mochingo-rich-black/15 bg-white/70">
                                        <Icon size={17} aria-hidden />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-sm font-bold leading-tight">{title}</span>
                                        <span className="block truncate text-xs text-mochingo-rich-black/55">{text}</span>
                                    </span>
                                </Link>
                            ))}
                        </div>

                        <div className="border-t border-mochingo-rich-black/10 p-2">
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setMenuOpen(false);
                                    api.post('/consumer/auth/logout').catch(() => undefined).finally(() => {
                                        logout();
                                        router.push('/');
                                    });
                                }}
                                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-bold transition-colors hover:bg-red-600/10 focus-visible:bg-red-600/10 focus-visible:outline-none"
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-700/25 text-red-700">
                                    <LogOut size={17} aria-hidden />
                                </span>
                                Sign out
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={() => { setError(null); setSignInOpen(true); }}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-mochingo-rich-black/25 px-4 text-sm font-bold transition-colors hover:border-mochingo-rich-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black"
            >
                <User size={16} aria-hidden /> Sign in
            </button>
            {signInOpen && <SignInDialog busy={busy} error={error} onSuccess={handleGoogleSuccess} onFail={() => setError('Google sign-in did not finish. Please try again.')} onClose={() => setSignInOpen(false)} />}
        </>
    );
}

/** Sign-in popup. In a portal on <body>: the header's blur effect would otherwise trap a fixed popup inside the header. */
function SignInDialog({ busy, error, onSuccess, onFail, onClose }: {
    busy: boolean;
    error: string | null;
    onSuccess: (credential?: string) => void;
    onFail: () => void;
    onClose: () => void;
}) {
    const closeRef = useRef(onClose);
    useEffect(() => {
        closeRef.current = onClose;
    });
    useEffect(() => {
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
        };
    }, []);

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div role="dialog" aria-modal="true" aria-labelledby="signin-title" className="relative w-full max-w-md rounded-t-[28px] bg-mochingo-warm-oat px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-8 text-mochingo-rich-black shadow-2xl sm:rounded-[28px] sm:p-9">
                <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-mochingo-rich-black/60 transition-colors hover:bg-mochingo-rich-black/5 hover:text-mochingo-rich-black">
                    <X size={20} />
                </button>
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-mochingo-rich-black text-mochingo-warm-oat">
                    <QrCode size={22} aria-hidden />
                </span>
                <h2 id="signin-title" className="text-2xl font-black tracking-tight sm:text-3xl">Sign in to Mochingo</h2>
                <p className="mt-3 text-sm leading-relaxed text-mochingo-rich-black/65">
                    Use your Google account to see your QR codes, your plans and how often your codes are scanned.
                </p>
                <ul className="mt-4 space-y-2 text-sm">
                    {['No password to remember', 'Your QR codes are saved to your account'].map((line) => (
                        <li key={line} className="flex items-center gap-2"><Check size={15} aria-hidden className="shrink-0" /> {line}</li>
                    ))}
                </ul>
                <div className="mt-7 flex min-h-[44px] justify-center">
                    {busy ? (
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-mochingo-rich-black/70"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Signing you in…</span>
                    ) : (
                        <GoogleLogin onSuccess={(r) => onSuccess(r.credential)} onError={onFail} shape="pill" theme="outline" size="large" text="continue_with" width="260" />
                    )}
                </div>
                <div aria-live="polite" className="min-h-5">
                    {error && <p role="alert" className="mt-4 text-center text-sm font-semibold text-red-700">{error}</p>}
                </div>
            </div>
        </div>,
        document.body
    );
}
