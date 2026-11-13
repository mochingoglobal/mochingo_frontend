'use client';

import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { Loader2, QrCode, X } from 'lucide-react';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import { friendlyError, googleLoginForFreeQr } from '@/lib/freeQrApi';

interface Props {
    open: boolean;
    onClose: () => void;
    /** Called after a successful sign-in; the auth store is already updated. */
    onSignedIn: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Sign-in prompt shown when someone presses "Generate QR" while signed out.
 * Bottom sheet on phones, centred card on larger screens.
 */
export default function FreeQrSignInDialog({ open, onClose, onSignedIn }: Props) {
    const login = useConsumerAuthStore((s) => s.login);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const hasClientId = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

    useEffect(() => {
        if (!open) return;
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
                return;
            }
            if (e.key !== 'Tab' || !panelRef.current) return;
            const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            previouslyFocused?.focus?.();
        };
    }, [open, onClose]);

    if (!open) return null;

    const handleSuccess = async (credential?: string) => {
        if (!credential) {
            setError('Google did not return a sign-in credential. Please try again.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const { user, token } = await googleLoginForFreeQr(credential);
            login(user, token);
            onSignedIn();
        } catch (err) {
            setError(friendlyError(err, 'Sign-in failed. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="free-qr-signin-title"
                className="mg-fade-up relative w-full max-w-md rounded-t-[28px] bg-mochingo-warm-oat px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 text-mochingo-rich-black shadow-2xl sm:rounded-[28px] sm:p-9"
            >
                <button
                    ref={closeRef}
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-mochingo-rich-black/60 transition-colors hover:bg-mochingo-rich-black/5 hover:text-mochingo-rich-black"
                >
                    <X size={20} />
                </button>

                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-mochingo-rich-black text-mochingo-warm-oat">
                    <QrCode size={22} aria-hidden />
                </div>
                <h2 id="free-qr-signin-title" className="text-2xl font-black tracking-tight sm:text-3xl">
                    Sign in to generate your QR
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-mochingo-rich-black/65 sm:text-base">
                    It&apos;s free. Sign in with Google to create and download your QR code.
                </p>

                <div className="mt-7 flex min-h-[44px] justify-center">
                    {busy ? (
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-mochingo-rich-black/70">
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Signing you in…
                        </span>
                    ) : hasClientId ? (
                        <GoogleLogin
                            onSuccess={(r) => handleSuccess(r.credential)}
                            onError={() => setError('Google sign-in failed. Please try again.')}
                            shape="pill"
                            theme="outline"
                            size="large"
                            text="continue_with"
                            // Google needs a pixel width (200-400). Fit it to narrow phones (dialog has 24px side padding).
                            width={String(Math.min(280, Math.max(200, window.innerWidth - 64)))}
                        />
                    ) : (
                        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                            Google sign-in is not configured on this site yet (missing
                            NEXT_PUBLIC_GOOGLE_CLIENT_ID).
                        </p>
                    )}
                </div>

                <div aria-live="polite" className="min-h-5">
                    {error && (
                        <p role="alert" className="mt-4 text-center text-sm font-medium text-red-600">
                            {error}
                        </p>
                    )}
                </div>

                <p className="mt-5 text-center text-xs leading-relaxed text-mochingo-rich-black/50">
                    We save your name, email and the links you generate with your account.
                </p>
            </div>
        </div>
    );
}
