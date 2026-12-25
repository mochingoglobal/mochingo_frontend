'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Sparkles } from 'lucide-react';
import { cardApiError, cardStudioApi } from '@/lib/cardStudioApi';
import type { CatalogTemplate } from '@/types/card-studio.types';
import Modal from './Modal';
import PurchaseDialog from './PurchaseDialog';
import { SOURCE_LABEL, STATE_LABEL, fmtDate, templateState } from './templateStatus';

/**
 * Subscriptions of this account. For each premium template the customer owns: status, expiry, how it was obtained,
 * "Use Template" (choose which of their cards gets it) and Renew as the secondary action.
 */
export default function TemplateSubscriptions() {
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({ queryKey: ['card-studio-catalog'], queryFn: cardStudioApi.catalog });
    const { data: cards } = useQuery({ queryKey: ['card-studio-my-cards'], queryFn: cardStudioApi.myCards });
    const [buying, setBuying] = useState<CatalogTemplate | null>(null);
    const [applying, setApplying] = useState<CatalogTemplate | null>(null);
    const [message, setMessage] = useState('');

    const apply = useMutation({
        mutationFn: ({ t, token }: { t: CatalogTemplate; token: string }) => cardStudioApi.saveDesign(token, { template_key: t.key }).then(() => t),
        onSuccess: (t) => {
            setApplying(null);
            setMessage(t.renderer_ready ? `${t.name} applied.` : `${t.name} selected. Its design is still under development, so the card keeps showing its current design until it is released.`);
            qc.invalidateQueries({ queryKey: ['card-studio-my-cards'] });
        },
        onError: (e) => setMessage(cardApiError(e)),
    });

    if (isLoading) return <div className="py-6"><Loader2 className="animate-spin" /></div>;
    const premium = data?.templates.filter((t) => t.tier === 'premium') ?? [];
    const mine = premium.filter((t) => t.subscription);
    const more = premium.filter((t) => !t.subscription && t.is_enabled);
    const eligible = (cards ?? []).filter((c) => !c.is_blocked);

    return (
        <section className="bg-[#F2EDE7] border rounded-2xl p-6 space-y-4" style={{ borderColor: '#D8D1C8' }}>
            <div className="flex items-center gap-2"><Sparkles size={16} /><h3 className="text-[13px] font-bold uppercase tracking-widest">Template subscriptions</h3></div>
            {message && <p role="status" className="text-sm font-medium">{message}</p>}

            {mine.length === 0 && <p className="text-[13px] opacity-70">You are using the free Classic template. Premium templates are bought for one year and can be used on any of your cards. Open a card to browse them.</p>}
            {mine.map((t) => {
                const s = t.subscription!;
                const state = templateState(t);
                const active = state === 'unlocked';
                const canRenew = t.purchasable && s.status !== 'revoked';
                return (
                    <div key={t.key} className="bg-white rounded-xl p-4 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="font-bold text-sm">{t.name}</p>
                                <p className={`text-xs font-semibold ${active ? 'text-emerald-700' : 'text-red-600'}`}>
                                    {active ? 'Active' : STATE_LABEL[state]}{active ? ` · expires ${fmtDate(s.expires_at)} (${s.days_left} days)` : state === 'expired' ? ` on ${fmtDate(s.expires_at)}` : ''}
                                </p>
                                <p className="text-[11px] opacity-60 mt-0.5">{SOURCE_LABEL[s.source] ?? s.source}</p>
                                {s.status === 'revoked' && <p className="text-xs opacity-70 mt-0.5">Please contact support.</p>}
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {active && (
                                eligible.length === 0
                                    ? <span className="text-xs opacity-70">Create a digital card to use this template.</span>
                                    : <button onClick={() => (eligible.length === 1 ? apply.mutate({ t, token: eligible[0].qr_token }) : setApplying(t))} disabled={apply.isPending} className="h-9 px-3 rounded-lg bg-mochingo-rich-black text-mochingo-warm-oat text-xs font-bold disabled:opacity-50">{eligible.length === 1 ? 'Use Template' : 'Manage Cards'}</button>
                            )}
                            {canRenew && (
                                <button onClick={() => setBuying(t)} className={`h-9 px-3 rounded-lg text-xs font-bold ${active ? 'border border-[#D8D1C8]' : 'bg-mochingo-rich-black text-mochingo-warm-oat'}`}>Renew Subscription</button>
                            )}
                        </div>
                    </div>
                );
            })}

            {more.length > 0 && (
                <details>
                    <summary className="text-[13px] font-bold cursor-pointer">More templates</summary>
                    <div className="mt-3 space-y-2">
                        {more.map((t) => (
                            <div key={t.key} className="bg-white rounded-xl p-3 flex items-center justify-between gap-3">
                                <div><p className="font-bold text-sm">{t.name}</p><p className="text-xs opacity-70">{t.price > 0 ? `₹${t.price} / year` : 'Not on sale yet'}</p></div>
                                {t.purchasable && <button onClick={() => setBuying(t)} className="h-9 px-3 rounded-lg border border-mochingo-rich-black text-xs font-bold">Purchase</button>}
                            </div>
                        ))}
                    </div>
                </details>
            )}

            {applying && (
                <Modal title={`Use ${applying.name} on…`} onClose={() => setApplying(null)}>
                    <p className="text-xs opacity-70 mb-3">Your {applying.name} subscription covers all your cards. Choose which card should use it. No extra payment.</p>
                    <div className="space-y-2">
                        {eligible.map((c) => (
                            <button key={c.qr_token} disabled={apply.isPending} onClick={() => apply.mutate({ t: applying, token: c.qr_token })} className="w-full text-left rounded-xl border border-[#E8E1D8] p-3 hover:border-[#111111] disabled:opacity-50">
                                <p className="font-bold text-sm">{c.name || 'Untitled card'}</p>
                                <p className="text-xs opacity-60">Now: {data?.templates.find((x) => x.key === c.template_key)?.name ?? c.template_key}{c.draft_template_key === applying.key ? ' · already chosen' : ''}</p>
                            </button>
                        ))}
                    </div>
                </Modal>
            )}
            {buying && data && (
                <PurchaseDialog template={buying} dummyPayments={data.dummy_payments} onClose={() => setBuying(null)} onPaid={(text) => { setBuying(null); setMessage(text); }} />
            )}
        </section>
    );
}
