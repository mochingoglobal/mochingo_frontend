'use client';

import Link from 'next/link';
import { Edit3 } from 'lucide-react';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import { useIsClient } from './useIsClient';

/** Shown only to the signed-in owner of the card; the server-rendered page is the same for everyone else. */
export function useIsOwner(ownerId: string) {
    const isClient = useIsClient();
    const { user, isAuthenticated } = useConsumerAuthStore();
    return isClient && Boolean(isAuthenticated && user && String(user.id) === String(ownerId));
}

export default function OwnerBar({ ownerId, token, daysLeft }: { ownerId: string; token: string; daysLeft: number }) {
    if (!useIsOwner(ownerId)) return null;
    return (
        <div className="w-full bg-[#111111] text-[#FAF6F0] px-4 py-2.5 flex items-center justify-between text-xs font-semibold shadow-md z-30">
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400" />Active Card • {daysLeft} days remaining (Yearly Plan)</span>
            <Link href={`/card?token=${token}&edit=true`} className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-full transition-colors"><Edit3 size={13} />Edit Card</Link>
        </div>
    );
}
