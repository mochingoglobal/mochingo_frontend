'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Copy, ExternalLink, Loader2, Pencil } from 'lucide-react';
import { cardStudioApi } from '@/lib/cardStudioApi';
import type { MyCard } from '@/types/card-studio.types';
import { fmtDate } from './templateStatus';

/** One row per digital card: its template, its status, and the Manage / View / Copy actions. */
export default function MyDigitalCards() {
    const { data: cards, isLoading } = useQuery({ queryKey: ['card-studio-my-cards'], queryFn: cardStudioApi.myCards });
    const { data: catalog } = useQuery({ queryKey: ['card-studio-catalog'], queryFn: cardStudioApi.catalog });
    const [copied, setCopied] = useState<string | null>(null);
    if (isLoading) return <div className="py-4"><Loader2 className="animate-spin" /></div>;
    if (!cards?.length) return null;

    const nameOf = (key: string) => catalog?.templates.find((t) => t.key === key)?.name ?? key;
    const status = (c: MyCard): { text: string; bad: boolean } => {
        if (c.is_blocked) return { text: 'Deactivated', bad: true };
        if (c.is_expired) return { text: 'Card expired', bad: true };
        const s = c.template_subscription;
        if (s && s.status !== 'active') return { text: s.status === 'revoked' ? 'Template access removed · card hidden' : `${nameOf(c.template_key)} expired · card hidden`, bad: true };
        return { text: 'Active', bad: false };
    };
    const copy = async (token: string) => {
        await navigator.clipboard.writeText(`${window.location.origin}/card/${token}`);
        setCopied(token);
        setTimeout(() => setCopied(null), 1800);
    };

    return (
        <section aria-label="Your digital cards" className="mb-10">
            <h3 className="text-[13px] font-bold uppercase tracking-widest mb-3">Your digital cards</h3>
            <div className="space-y-3">
                {cards.map((c) => {
                    const st = status(c);
                    const draft = c.draft_template_key;
                    return (
                        <div key={c.qr_token} className="bg-white border rounded-2xl p-4 flex flex-wrap items-center gap-3 justify-between" style={{ borderColor: '#D8D1C8' }}>
                            <div className="min-w-[11rem] flex-1">
                                <p className="font-bold truncate">{c.name || 'Untitled card'}{c.role ? <span className="font-normal opacity-60"> · {c.role}</span> : null}</p>
                                <p className="text-xs mt-0.5">
                                    Template: <strong>{nameOf(c.template_key)}</strong>
                                    {draft && <span className="text-amber-700"> · {nameOf(draft)} chosen (design in development)</span>}
                                </p>
                                <p className={`text-xs font-semibold mt-0.5 ${st.bad ? 'text-red-600' : 'text-emerald-700'}`}>{st.text}{!st.bad && c.template_subscription && ` · template valid to ${fmtDate(c.template_subscription.expires_at)}`}</p>
                            </div>
                            <div className="flex flex-wrap gap-2 shrink-0">
                                <Link href={`/card?token=${c.qr_token}&edit=true`} className="h-9 px-3 rounded-lg bg-mochingo-rich-black text-mochingo-warm-oat text-xs font-bold inline-flex items-center gap-1.5"><Pencil size={13} />Manage Card</Link>
                                <Link href={`/card/${c.qr_token}`} target="_blank" className="h-9 px-3 rounded-lg border border-mochingo-rich-black text-xs font-bold inline-flex items-center gap-1.5"><ExternalLink size={13} />View Card</Link>
                                <button onClick={() => copy(c.qr_token)} className="h-9 px-3 rounded-lg border border-[#D8D1C8] text-xs font-bold inline-flex items-center gap-1.5"><Copy size={13} />{copied === c.qr_token ? 'Copied' : 'Copy Link'}</button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
