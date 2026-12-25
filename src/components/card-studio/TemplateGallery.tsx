'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2 } from 'lucide-react';
import { cardApiError, cardStudioApi } from '@/lib/cardStudioApi';
import type { CatalogTemplate } from '@/types/card-studio.types';
import Modal from './Modal';
import PurchaseDialog from './PurchaseDialog';
import TemplateThumb from './TemplateThumb';
import { STATE_LABEL, fmtDate, templateState } from './templateStatus';

const DEV_NOTE = 'This design is still under development. Your choice is saved for this card, but it will not be published, and your card keeps showing what it shows now, until the design is released.';

/**
 * All eight templates for ONE card, with each template's real status for this account. Choosing an unlocked
 * template needs no payment. The public card only changes when the template's design has been released.
 */
export default function TemplateGallery({ cardToken, onChanged }: { cardToken: string; onChanged?: () => void }) {
    const qc = useQueryClient();
    const { data: catalog, isLoading } = useQuery({ queryKey: ['card-studio-catalog'], queryFn: cardStudioApi.catalog });
    const { data: design, refetch } = useQuery({ queryKey: ['card-studio-design', cardToken], queryFn: () => cardStudioApi.getDesign(cardToken) });
    const [preview, setPreview] = useState<CatalogTemplate | null>(null);
    const [buying, setBuying] = useState<CatalogTemplate | null>(null);
    const [message, setMessage] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);

    const choose = useMutation({
        mutationFn: (t: CatalogTemplate) => cardStudioApi.saveDesign(cardToken, { template_key: t.key }).then((d) => ({ d, t })),
        onSuccess: ({ t }) => {
            setPreview(null);
            setMessage({ tone: 'ok', text: t.renderer_ready ? `${t.name} is now your card's template.` : `${t.name} selected for this card. ${DEV_NOTE}` });
            qc.invalidateQueries({ queryKey: ['card-studio-my-cards'] });
            refetch();
            onChanged?.();
        },
        onError: (e) => setMessage({ tone: 'bad', text: cardApiError(e) }),
    });

    if (isLoading || !catalog || !design) return <div className="py-6"><Loader2 className="animate-spin" /></div>;
    const published = design.template_key;
    const draft = design.draft_template_key;

    const actions = (t: CatalogTemplate) => {
        const state = templateState(t);
        const isCurrent = t.key === published && !draft;
        const isDraft = t.key === draft;
        const btn = 'h-9 px-3 rounded-lg text-[12px] font-bold disabled:opacity-50';
        const primary = `${btn} bg-[#111111] text-[#FAF6F0]`;
        const secondary = `${btn} border border-[#D8D0C5]`;
        if (isCurrent) return <span className="text-[12px] font-bold text-emerald-700 inline-flex items-center gap-1"><Check size={14} />Currently selected</span>;
        if (isDraft) return <span className="text-[12px] font-bold text-amber-700">Selected · in development</span>;
        if (state === 'free' || state === 'unlocked') return <button disabled={choose.isPending} className={primary} onClick={() => choose.mutate(t)}>Use Template</button>;
        if (state === 'locked') return (<><button className={secondary} onClick={() => setPreview(t)}>Preview</button><button className={primary} onClick={() => setBuying(t)}>Purchase</button></>);
        if (state === 'expired') return (<><button className={secondary} onClick={() => setPreview(t)}>Preview</button><button className={primary} onClick={() => setBuying(t)}>Renew Subscription</button></>);
        return <button className={secondary} onClick={() => setPreview(t)}>Preview</button>;
    };

    return (
        <section aria-label="Choose a template" className="rounded-3xl border border-[#E8E1D8] bg-white p-5 sm:p-6">
            <h2 className="text-[15px] font-black tracking-tight">Choose a template</h2>
            <p className="text-[12.5px] text-[#7A746E] mt-1 mb-4">Applies to this card only. Your contact details and each template&apos;s saved settings are kept when you switch.</p>
            {message && <p role="status" className={`text-[13px] font-medium rounded-xl p-3 mb-4 ${message.tone === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{message.text}</p>}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {catalog.templates.map((t) => {
                    const state = templateState(t);
                    const selected = t.key === (draft ?? published);
                    return (
                        <div key={t.key} className={`rounded-2xl border p-3 flex flex-col gap-2 ${selected ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#E8E1D8]'}`}>
                            <TemplateThumb template={t} />
                            <div>
                                <p className="font-bold text-[13.5px] leading-tight">{t.name}</p>
                                <p className={`text-[11px] font-semibold ${state === 'unlocked' || state === 'free' ? 'text-emerald-700' : state === 'locked' || state === 'unavailable' ? 'text-[#8E877F]' : 'text-red-600'}`}>
                                    {STATE_LABEL[state]}{state === 'unlocked' && t.subscription ? ` · to ${fmtDate(t.subscription.expires_at)}` : ''}
                                </p>
                                {!t.renderer_ready && t.tier === 'premium' && <p className="text-[10.5px] text-[#8E877F]">Design in development</p>}
                            </div>
                            <div className="mt-auto flex flex-wrap items-center gap-2">{actions(t)}</div>
                        </div>
                    );
                })}
            </div>

            {preview && (
                <Modal title={`${preview.name} preview`} onClose={() => setPreview(null)}>
                    <TemplateThumb template={preview} large />
                    <p className="text-sm mt-4">{preview.price > 0 ? `₹${preview.price} per year` : ''}</p>
                    {!preview.renderer_ready && <p className="text-xs bg-amber-50 text-amber-800 rounded-lg p-2 mt-3">A stylised preview only. The full design is still under development.</p>}
                    <div className="flex gap-2 mt-4">
                        {templateState(preview) === 'locked' && <button className="h-11 px-4 rounded-xl bg-[#111111] text-[#FAF6F0] text-sm font-bold" onClick={() => { setBuying(preview); setPreview(null); }}>Purchase</button>}
                        {templateState(preview) === 'expired' && <button className="h-11 px-4 rounded-xl bg-[#111111] text-[#FAF6F0] text-sm font-bold" onClick={() => { setBuying(preview); setPreview(null); }}>Renew Subscription</button>}
                    </div>
                </Modal>
            )}
            {buying && (
                <PurchaseDialog
                    template={buying}
                    dummyPayments={catalog.dummy_payments}
                    onClose={() => setBuying(null)}
                    onPaid={(text) => { setBuying(null); setMessage({ tone: 'ok', text: `${text} You can now choose it for this card.` }); }}
                />
            )}
        </section>
    );
}
