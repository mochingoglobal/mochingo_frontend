/**
 * What a Smart QR opens: /q/<token>. Resolved on the server so the visitor is redirected immediately.
 * Expired and unknown codes get a plain message instead.
 * "demo-…" tokens are the free try-it codes: they show where they point and never redirect by themselves.
 */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Clock, QrCode, WifiOff } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Smart QR', robots: { index: false, follow: false } };

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5010').replace(/\/api\/?$/, '');

type Result = { state: 'ok'; url: string } | { state: 'expired' } | { state: 'unset' } | { state: 'invalid' } | { state: 'ended' } | { state: 'error' };

async function resolve(token: string, demo: boolean): Promise<Result> {
    const requestHeaders = await headers();
    const prefetch = /prefetch|prerender/i.test(`${requestHeaders.get('sec-purpose') ?? ''} ${requestHeaders.get('purpose') ?? ''}`);
    try {
        const res = await fetch(`${API_ORIGIN}/api/smart-qr/${demo ? `demo/${encodeURIComponent(token)}/resolve` : `resolve/${encodeURIComponent(token)}`}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            // The visitor's user agent lets the server skip crawlers and link previews when counting.
            body: JSON.stringify({ user_agent: prefetch ? 'prefetch-bot/1' : requestHeaders.get('user-agent') ?? '' }),
            cache: 'no-store',
        });
        if (!res.ok) return { state: 'error' };
        return (await res.json()).data as Result;
    } catch {
        return { state: 'error' };
    }
}

const COPY = {
    expired: { icon: Clock, title: 'QR expired', text: 'This QR code has expired. If it is yours, renew your plan to switch it back on.' },
    unset: { icon: QrCode, title: 'Not set up yet', text: 'This QR code is ready but its owner has not chosen where it opens yet. Please check back later.' },
    invalid: { icon: QrCode, title: 'Invalid QR code', text: 'We could not find this QR code.' },
    ended: { icon: Clock, title: 'Demo ended', text: 'This was a short try-it code and it has switched off. Get your own Smart QR to keep one working.' },
    error: { icon: WifiOff, title: 'Something went wrong', text: 'We could not open this QR code just now. Please scan it again in a moment.' },
} as const;

export default async function SmartScanPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    const demo = token.startsWith('demo-');
    const result = await resolve(token, demo);
    // A demo can be made by anyone without signing in, so the visitor sees the link and chooses to open it.
    if (result.state === 'ok' && demo) return <DemoScan url={result.url} />;
    if (result.state === 'ok') redirect(result.url);

    const { icon: Icon, title, text } = COPY[result.state];
    return (
        <main className="flex min-h-screen items-center justify-center bg-mochingo-rich-black px-6 text-center text-mochingo-warm-oat">
            <div className="max-w-sm">
                <Icon className="mx-auto h-14 w-14" aria-hidden />
                <h1 className="mt-6 text-4xl font-black tracking-tighter">{title}</h1>
                <p className="mt-3 leading-relaxed text-mochingo-warm-oat/70">{text}</p>
                {result.state === 'expired' && (
                    <Link href="/smart-qr/dashboard" className="mt-8 inline-flex h-12 items-center rounded-full bg-mochingo-warm-oat px-7 text-sm font-bold text-mochingo-rich-black">
                        Owner: renew
                    </Link>
                )}
                {result.state === 'ended' && (
                    <Link href="/smart-qr" className="mt-8 inline-flex h-12 items-center rounded-full bg-mochingo-warm-oat px-7 text-sm font-bold text-mochingo-rich-black">
                        See Smart QR plans
                    </Link>
                )}
                <p className="mt-10 text-xs text-mochingo-warm-oat/45">Mochingo Smart QR</p>
            </div>
        </main>
    );
}

function DemoScan({ url }: { url: string }) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-mochingo-rich-black px-6 text-center text-mochingo-warm-oat">
            <div className="w-full max-w-sm">
                <QrCode className="mx-auto h-12 w-12" aria-hidden />
                <h1 className="mt-5 text-3xl font-black tracking-tighter">Smart QR demo</h1>
                <p className="mt-3 text-sm text-mochingo-warm-oat/70">Right now this code opens:</p>
                <p className="mt-2 break-all rounded-2xl border border-mochingo-warm-oat/25 px-4 py-3 text-base font-bold">{url}</p>
                <a href={url} rel="noopener noreferrer nofollow" className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-mochingo-warm-oat px-7 text-sm font-bold text-mochingo-rich-black">
                    Open this link
                </a>
                <p className="mt-4 text-xs leading-relaxed text-mochingo-warm-oat/55">
                    This is a test code made by a visitor. Only open the link if you trust it. A purchased Smart QR opens its link straight away.
                </p>
            </div>
        </main>
    );
}
