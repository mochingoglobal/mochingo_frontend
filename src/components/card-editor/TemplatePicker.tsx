'use client';

import { useState } from 'react';
import { Check, Lock, Maximize2, Pencil } from 'lucide-react';
import type { PublicCardProfile } from '@/lib/publicCard';
import { cardStudioApi } from '@/lib/cardStudioApi';
import { photosOf, reusablePhotos } from '@/lib/photoReuse';
import SwitchPhotosDialog, { type SwitchChoice } from './SwitchPhotosDialog';
import { demoFor, thumbFor } from './templateDemos';
import { FullScreenPreview, LiveThumb } from './PreviewPane';
import { fmtDate, STATE_LABEL, templateState } from '../card-studio/templateStatus';
import type { CatalogTemplate } from '@/types/card-studio.types';
import { Section } from './Field';
import type { CardEditorState } from './useCardEditor';

const badgeClass = (state: ReturnType<typeof templateState>) =>
    state === 'free' ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
    : state === 'unlocked' ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
    : state === 'locked' ? 'bg-amber-50 text-amber-800 border-amber-100'
    : 'bg-red-50 text-red-700 border-red-100';

/** All templates with their access status. Choosing one previews it; saving applies it (if the customer may use it). */
export default function TemplatePicker({ ed, onBuy, card, token }: { ed: CardEditorState; onBuy: (t: CatalogTemplate) => void; card: PublicCardProfile; token: string }) {
    const { draft, original, server, templates, selectedTemplate, canEdit } = ed;
    const [viewing, setViewing] = useState<CatalogTemplate | null>(null);
    const [switching, setSwitching] = useState<CatalogTemplate | null>(null);
    if (!draft || !original || !server) return null;
    const demo = (key: string) => demoFor(key, card);
    // Picking another template: if the one being left holds photos, ask what should happen to them first.
    const pick = (t: CatalogTemplate) => {
        if (t.key === draft.selected) return;
        if (photosOf(draft.settings[draft.selected]).length > 0) setSwitching(t);
        else ed.update((d) => { d.selected = t.key; });
    };
    const leaving = selectedTemplate;
    const leavingSettings = leaving ? draft.settings[leaving.key] : undefined;
    const fits = switching && leaving ? reusablePhotos(leavingSettings, leaving, switching, draft.settings[switching.key]) : {};
    const choose = async (c: SwitchChoice) => {
        if (!switching || !leaving) return;
        if (c === 'delete') {
            await cardStudioApi.discardPhotos(token, leaving.key, photosOf(leavingSettings));
            ed.forgetPhotos(leaving.key);
        }
        ed.update((d) => {
            if (c === 'use') for (const [slot, url] of Object.entries(fits)) d.settings[switching.key].images[slot] = url;
            d.selected = switching.key;
        });
        setSwitching(null);
    };
    const live = server.template_key;
    const sel = selectedTemplate;
    const state = sel ? templateState(sel) : null;

    return (
        <div className="space-y-4">
            <Section title="Choose a template" description="Tap a template to see your own card in it on the right. The expand button shows the sample design full screen. Locked templates can be previewed before you buy.">
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Templates">
                    {templates.map((t) => {
                        const st = templateState(t);
                        const isSel = draft.selected === t.key;
                        return (
                            <div key={t.key} className="relative">
                            <div role="radio" tabIndex={0} aria-checked={isSel} aria-label={`${t.name} template`} onClick={() => pick(t)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(t); } }} className={`w-full text-left rounded-2xl border p-2.5 bg-white transition cursor-pointer ${isSel ? 'border-[#5B2FD0] ring-2 ring-[#5B2FD0]/25' : 'border-[#E5E0F2] hover:border-[#B9A8EC]'}`}>
                                <div className="relative">{thumbFor(t.key) ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={thumbFor(t.key)} alt={`${t.name} template`} className="w-full aspect-[3/4] object-cover object-top rounded-xl border border-[#E5DFD4]" />
                                ) : <LiveThumb card={demo(t.key).card} template={t} settings={demo(t.key).settings} token={token} />}{st !== 'free' && st !== 'unlocked' && <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"><Lock size={12} /></span>}</div>
                                <div className="flex items-center justify-between gap-2 mt-2">
                                    <span className="font-extrabold text-[14px] text-[#111111]">{t.name}</span>
                                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${badgeClass(st)}`}>{STATE_LABEL[st]}</span>
                                </div>
                                <div className="flex flex-wrap gap-1 mt-1.5 min-h-5">
                                    {live === t.key && <span className="text-[10.5px] font-bold text-[#4B22B5] bg-[#EFE9FF] rounded-full px-2 py-0.5">Live on your card</span>}
                                    {server.draft_template_key === t.key && <span className="text-[10.5px] font-bold text-slate-700 bg-slate-100 rounded-full px-2 py-0.5">Saved as draft</span>}
                                    {isSel && <span className="text-[10.5px] font-bold text-white bg-[#5B2FD0] rounded-full px-2 py-0.5 flex items-center gap-1"><Check size={10} />Selected</span>}
                                </div>
                            </div>
                            <button type="button" onClick={() => setViewing(t)} aria-label={`Open ${t.name} full screen`} title="Full screen" className="absolute w-9 h-9 rounded-full bg-white/95 border border-[#DDD6CC] flex items-center justify-center shadow-sm cursor-pointer" style={{ right: 18, bottom: 78 }}><Maximize2 size={15} /></button>
                            </div>
                        );
                    })}
                </div>
            </Section>
            {switching && leaving && <SwitchPhotosDialog from={leaving.name} to={switching.name} photos={photosOf(leavingSettings)} usable={Object.keys(fits).length} deleteBlocked={server.template_key === leaving.key} onChoose={choose} onCancel={() => setSwitching(null)} />}
            {viewing && <FullScreenPreview card={demo(viewing.key).card} template={viewing} settings={demo(viewing.key).settings} token={token} onClose={() => setViewing(null)} />}

            {sel && state && (
                <Section title={`${sel.name}`} description={sel.description}>
                    {canEdit ? (
                        <div className="text-[13.5px] text-[#3A352F] space-y-2">
                            {sel.tier === 'premium' && sel.subscription && <p className="flex items-center gap-2"><Check size={15} className="text-emerald-600" />Unlocked for your account until {fmtDate(sel.subscription.expires_at)}. It works on any of your cards.</p>}
                            {!sel.renderer_ready && <p className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200 p-3"><Pencil size={15} className="mt-0.5 shrink-0" /><span>This design is still in development. You can customise it now and your choices are saved, but your public card keeps showing <strong>{templates.find((t) => t.key === live)?.name ?? 'its current design'}</strong> until it is released.</span></p>}
                            <p>Use the other tabs to change the details, colours and links.</p>
                        </div>
                    ) : (
                        <div className="space-y-3 text-[13.5px] text-[#3A352F]">
                            <p>{state === 'locked' ? 'You are previewing this template with your own details. Nothing here is saved.' : state === 'expired' ? 'Your access to this template has ended. Renew to edit it again.' : state === 'revoked' ? 'Access to this template was removed from your account.' : 'This template is not available to you right now.'}</p>
                            {(state === 'locked' || state === 'expired') && sel.purchasable && (
                                <button type="button" onClick={() => onBuy(sel)} className="h-12 px-5 rounded-xl bg-[#5B2FD0] hover:bg-[#4B22B5] text-white font-bold text-[14.5px] cursor-pointer">
                                    {state === 'expired' ? 'Renew template' : 'Buy template'} · {sel.currency === 'INR' ? '₹' : ''}{sel.price}/year
                                </button>
                            )}
                        </div>
                    )}
                </Section>
            )}
        </div>
    );
}
