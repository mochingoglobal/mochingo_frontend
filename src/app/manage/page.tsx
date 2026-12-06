'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import BackButton from '@/components/site/BackButton';
import { GoogleLogin } from '@react-oauth/google';
import { ChevronDown, Check, ExternalLink, LogOut } from 'lucide-react';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import type { StoreView } from '@/types/store.types';
import { friendlyError } from '@/lib/storeApi';
import StoreManager from '@/components/store-manager/StoreManager';
import { Btn, Empty, Notice, Sheet, Spinner, focusRing } from '@/components/store/kit';
import { cn } from '@/lib/utils';

const LAST_KEY = 'mochingo-last-store';

export default function ManagePage() {
    const { token, user, isAuthenticated, login, logout, _hasHydrated } = useConsumerAuthStore();
    const [stores, setStores] = useState<StoreView[] | null>(null);
    const [activeId, setActiveId] = useState<string>('');
    const [error, setError] = useState('');
    const [switcher, setSwitcher] = useState(false);
    const [signingIn, setSigningIn] = useState(false);

    const loadStores = useCallback(async () => {
        if (!token) return;
        try {
            const res = await api.get('/consumer/stores', { headers: { Authorization: `Bearer ${token}` } });
            const list = res.data.data.stores as StoreView[];
            setStores(list);
            let saved = '';
            try {
                saved = localStorage.getItem(LAST_KEY) || '';
            } catch {
                /* storage can be blocked; the first store is used */
            }
            setActiveId(list.find((s) => s.id === saved)?.id || list[0]?.id || '');
            setError('');
        } catch (err) {
            setError(friendlyError(err, 'Could not load your stores.'));
        }
    }, [token]);

    useEffect(() => {
        if (_hasHydrated && isAuthenticated) loadStores();
    }, [_hasHydrated, isAuthenticated, loadStores]);

    const choose = (id: string) => {
        setActiveId(id);
        setSwitcher(false);
        try {
            localStorage.setItem(LAST_KEY, id);
        } catch {
            /* ignore */
        }
    };

    const onGoogle = async (credential?: string) => {
        if (!credential) return;
        setSigningIn(true);
        try {
            const res = await api.post('/consumer/auth/google', { credential });
            login(res.data.data.user, res.data.data.token);
        } catch (err) {
            setError(friendlyError(err, 'Sign-in failed. Try again.'));
        } finally {
            setSigningIn(false);
        }
    };

    const shell = (children: React.ReactNode) => <main className="dark min-h-dvh bg-mochingo-rich-black text-mochingo-warm-oat">{children}</main>;

    if (!_hasHydrated) return shell(<Spinner />);

    if (!isAuthenticated || !token) {
        return shell(
            <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
                <BackButton fallback="/" className="mb-8 self-start" />
                <p className="text-sm font-semibold text-mochingo-warm-oat/55">Mochingo</p>
                <h1 className="mt-2 text-4xl font-bold leading-tight">Manage your store</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-mochingo-warm-oat/65">
                    Sign in with the Google account your store was set up with. Update prices, mark items out of stock and post offers from your phone.
                </p>
                <div className="mt-8 flex min-h-11 justify-center sm:justify-start">
                    {signingIn ? <Spinner label="Signing in" /> : <GoogleLogin onSuccess={(r) => onGoogle(r.credential)} onError={() => setError('Google sign-in did not finish. Try again.')} shape="pill" />}
                </div>
                {error && (
                    <div className="mt-5">
                        <Notice tone="bad">{error}</Notice>
                    </div>
                )}
                <p className="mt-8 text-sm text-mochingo-warm-oat/50">
                    Don’t have a store yet?{' '}
                    <Link href="/get-a-store" className="font-semibold text-mochingo-warm-oat underline">
                        See plans
                    </Link>
                </p>
            </div>
        );
    }

    const active = stores?.find((s) => s.id === activeId);

    return shell(
        <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
            <BackButton fallback="/profile" fixed label="Back to profile" className="mb-2" />
            <header className="sticky top-0 z-30 -mx-4 mb-5 flex items-center justify-between gap-3 border-b border-white/10 bg-black/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
                <button onClick={() => stores && stores.length > 1 && setSwitcher(true)} className={cn('flex min-w-0 items-center gap-2 rounded-full py-1.5 pl-1 pr-3', focusRing, stores && stores.length > 1 && 'hover:bg-white/8')} aria-label="Switch store" aria-haspopup="dialog">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mochingo-warm-oat text-base font-bold text-mochingo-rich-black">
                        {active?.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={active.logo.thumb} alt="" className="h-full w-full object-cover" />
                        ) : (
                            (active?.name || user?.name || 'M')[0]
                        )}
                    </span>
                    <span className="min-w-0 text-left">
                        <span className="block truncate text-[15px] font-bold leading-tight">{active?.name || 'Your stores'}</span>
                        <span className="block truncate text-xs text-mochingo-warm-oat/50">{user?.email}</span>
                    </span>
                    {stores && stores.length > 1 && <ChevronDown className="h-4 w-4 shrink-0 text-mochingo-warm-oat/60" aria-hidden />}
                </button>
                <div className="flex shrink-0 items-center gap-1">
                    {active && (
                        <a href={active.public_url} target="_blank" rel="noreferrer" aria-label="Open public store" className={cn('flex h-10 w-10 items-center justify-center rounded-full text-mochingo-warm-oat/70 hover:bg-white/10', focusRing)}>
                            <ExternalLink className="h-5 w-5" />
                        </a>
                    )}
                    <button
                        onClick={() => {
                            api.post('/consumer/auth/logout').catch(() => undefined);
                            logout();
                            setStores(null);
                        }}
                        aria-label="Sign out"
                        className={cn('flex h-10 w-10 items-center justify-center rounded-full text-mochingo-warm-oat/70 hover:bg-white/10', focusRing)}
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                </div>
            </header>

            {error && <Notice tone="bad" action={<Btn size="sm" variant="ghost" onClick={loadStores}>Try again</Btn>}>{error}</Notice>}
            {!stores && !error && <Spinner label="Loading your stores" />}
            {stores && stores.length === 0 && (
                <Empty
                    title="No store linked to this account"
                    body={`We could not find a store for ${user?.email}. Sign in with the Google account Mochingo set your store up with, or ask us to link this one.`}
                    action={
                        <Link href="/get-a-store" className="inline-flex h-11 items-center rounded-full bg-mochingo-warm-oat px-5 text-sm font-semibold text-mochingo-rich-black">
                            See plans
                        </Link>
                    }
                />
            )}
            {active && <StoreManager key={active.id} scope={{ kind: 'owner', storeId: active.id, token }} />}

            <Sheet open={switcher} onClose={() => setSwitcher(false)} title="Your stores">
                <ul className="space-y-2">
                    {stores?.map((s) => (
                        <li key={s.id}>
                            <button onClick={() => choose(s.id)} className={cn('flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left', focusRing, s.id === activeId ? 'border-mochingo-warm-oat bg-white/[0.06]' : 'border-white/12')}>
                                <span className="min-w-0">
                                    <span className="block truncate font-semibold">{s.name}</span>
                                    <span className="block truncate text-xs text-mochingo-warm-oat/50">
                                        {s.plan_name || 'No plan'} · {s.lifecycle.state === 'active' ? `${s.lifecycle.days_left} days left` : s.lifecycle.state}
                                    </span>
                                </span>
                                {s.id === activeId && <Check className="h-5 w-5 shrink-0" aria-hidden />}
                            </button>
                        </li>
                    ))}
                </ul>
            </Sheet>
        </div>
    );
}
