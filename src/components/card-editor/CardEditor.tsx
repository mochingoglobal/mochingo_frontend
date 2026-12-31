'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, Hash, ImageIcon, LayoutTemplate, Layers, Link2, Loader2, Palette, User, X } from 'lucide-react';
import type { PublicCardProfile } from '@/lib/publicCard';
import type { CatalogTemplate } from '@/types/card-studio.types';
import PurchaseDialog from '../card-studio/PurchaseDialog';
import { templateState } from '../card-studio/templateStatus';
import AppearanceSection from './AppearanceSection';
import CustomiseSection from './CustomiseSection';
import LinksSection from './LinksSection';
import { blankLink } from '@/lib/cardLinks';
import PreviewPane, { type PreviewPage } from './PreviewPane';
import ShowcaseSection from './ShowcaseSection';
import StatsSection from './StatsSection';
import { useShowcase } from './useShowcase';
import { ContactSection, ProfileSection } from './ProfileSection';
import PageButtonSettings from './PageButtonSettings';
import ResetLook from './ResetLook';
import TemplatePicker from './TemplatePicker';
import { useCardEditor } from './useCardEditor';
import StepHub, { type Step } from './StepHub';

type Tab = 'hub' | 'template' | 'details' | 'photos' | 'style' | 'showcase' | 'links' | 'stats';

/**
 * The customer's card editor. On a wide screen the controls sit beside a live preview; on a phone the preview opens
 * from a button. Everything is a draft until "Save changes"; "Cancel" throws the draft away.
 */
export default function CardEditor({ token }: { token: string }) {
    const router = useRouter();
    const ed = useCardEditor(token);
    const [tab, setTab] = useState<Tab>('hub');
    const [buying, setBuying] = useState<CatalogTemplate | null>(null);
    const [showPreview, setShowPreview] = useState(false);
    const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [confirmPublish, setConfirmPublish] = useState(false);
    const [previewPage, setPreviewPage] = useState<PreviewPage>('profile');
    const [dismissedDraft, setDismissedDraft] = useState(false);

    // Warn before a refresh or tab close throws unsaved changes away.
    useEffect(() => {
        if (!ed.dirty) return;
        const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [ed.dirty]);

    const t = ed.selectedTemplate;
    const showcase = useShowcase(token, t?.key, Boolean(t?.showcase));
    const templateLinks = ed.selectedSettings?.links ?? [];
    const showcaseLink = templateLinks.find((l) => l.kind === 'showcase');
    const showcaseLinkState: 'none' | 'hidden' | 'added' = !showcaseLink ? 'none' : showcaseLink.visible ? 'added' : 'hidden';
    const addShowcaseLink = () => {
        if (!t?.showcase) return;
        if (templateLinks.length >= (ed.catalog?.link_rules.max_links ?? 8)) { setNotice({ ok: false, text: 'You have reached the link limit. Remove a link first.' }); return; }
        const label = t.showcase.label.toLowerCase();
        ed.update((d) => { d.settings[t.key].links.push({ ...blankLink(), kind: 'showcase', label: `View ${label}`, icon: 'menu' }); });
        setNotice({ ok: true, text: `Added. Press Save changes to put the ${label} link on your card.` });
    };
    const changeTab = (next: Tab) => { setTab(next); setPreviewPage(next === 'showcase' ? 'showcase' : 'profile'); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); };
    const steps = useMemo<Step[]>(() => {
        if (!t || !ed.draft) return [];
        const settings = ed.selectedSettings;
        const live = ed.server?.template_key === t.key;
        const list: Step[] = [
            { key: 'template', icon: LayoutTemplate, title: 'Template', summary: `${t.name}${live ? ' · live on your card' : ' · not live yet'}` },
            { key: 'details', icon: User, title: 'Your details', summary: [ed.draft.profile.name, ed.draft.profile.role].filter(Boolean).join(' · ') || 'Photo, name, phone, e-mail' },
        ];
        const extra = t.image_slots.filter((s) => s.key !== 'portrait');
        if (extra.length) {
            const added = extra.filter((s) => settings.images[s.key]).length;
            list.push({ key: 'photos', icon: ImageIcon, title: 'More photos', summary: `${added} of ${extra.length} added`, attention: added === 0 });
        }
        if (t.theme_keys.length || t.option_fields.length) list.push({ key: 'style', icon: Palette, title: 'Colours and style', summary: t.option_fields.length ? `Colours and ${t.name} settings` : 'Choose your colours' });
        const statsField = t.option_fields.find((f) => f.type === 'stats');
        if (statsField) {
            const raw = settings.options[statsField.key];
            const n = Array.isArray(raw) ? raw.length : 0;
            list.push({ key: 'stats', icon: Hash, title: 'Your numbers', summary: n ? `${n} ${n === 1 ? 'number' : 'numbers'} shown` : 'Add e.g. 48K Followers', attention: n === 0 });
        }
        if (t.capabilities.includes('custom_links')) {
            const n = settings.links.length;
            list.push({ key: 'links', icon: Link2, title: t.link_images ? 'Photo buttons' : 'Buttons and links', summary: n ? `${n} ${n === 1 ? 'button' : 'buttons'}` : 'None yet' });
        }
        if (t.showcase) list.push({ key: 'showcase', icon: Layers, title: t.showcase.label, summary: showcase.data ? `${showcase.items.length} ${showcase.items.length === 1 ? 'item' : 'items'}` : 'Add your work' });
        return list;
    }, [t, ed.draft, ed.selectedSettings, ed.server?.template_key, showcase.data, showcase.items.length]);
    const activeTab = tab === 'hub' || steps.some((x) => x.key === tab) ? tab : 'hub';
    const activeStep = steps.find((x) => x.key === activeTab);

    const previewCard: PublicCardProfile | null = ed.draft && ed.server ? { owner_id: '', qr_token: token, ...ed.draft.profile } : null;

    if (ed.loading) return <div className="min-h-screen flex items-center justify-center bg-[#F1F0F8]"><Loader2 className="animate-spin text-[#5B2FD0]" size={30} aria-label="Loading your card" /></div>;
    if (ed.loadError || !ed.draft || !t || !previewCard) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F1F0F8] p-6">
                <div className="bg-white rounded-3xl border border-[#E5E0F2] p-8 max-w-sm text-center">
                    <AlertCircle className="mx-auto text-red-500 mb-3" size={32} />
                    <h1 className="text-xl font-extrabold mb-1">We could not open this card</h1>
                    <p className="text-sm text-[#6B6560] mb-5">{ed.loadError ?? 'Please try again.'}</p>
                    <div className="flex gap-2 justify-center"><button onClick={() => void ed.reload()} className="h-11 px-5 rounded-xl bg-[#5B2FD0] text-white font-bold text-sm cursor-pointer">Try again</button><button onClick={() => router.push('/profile')} className="h-11 px-5 rounded-xl border border-[#DDD6CC] font-bold text-sm cursor-pointer">Back</button></div>
                </div>
            </div>
        );
    }

    const state = templateState(t);
    const doSave = async (confirmed = false) => {
        setNotice(null);
        setConfirmPublish(false);
        const res = await ed.save(confirmed);
        setNotice({ ok: res.ok, text: res.message });
    };
    const onSave = () => (ed.needsPublishConfirm ? setConfirmPublish(true) : void doSave());
    const published = ed.byKey.get(ed.server?.template_key ?? '');
    // A template the customer saved as a draft earlier that has since been released: offer to publish it, never do it silently.
    const draftKey = ed.server?.draft_template_key ?? null;
    const draftTemplate = draftKey ? ed.byKey.get(draftKey) : undefined;
    const draftReady = Boolean(draftTemplate && draftTemplate.renderer_ready && ed.usable(draftTemplate) && !dismissedDraft && draftKey !== ed.server?.template_key);
    const cancel = () => (ed.dirty ? setConfirmCancel(true) : router.push('/profile'));
    const previewBack = ed.original && ed.usable(ed.byKey.get(ed.original.selected)) ? ed.original.selected : 'classic';

    const panel = (
        <div className="space-y-4">
            {activeTab === 'hub' && <StepHub steps={steps} onOpen={(k) => changeTab(k as Tab)} />}
            {activeTab === 'template' && <TemplatePicker ed={ed} onBuy={setBuying} card={previewCard} token={token} />}
            {activeTab === 'details' && <><ProfileSection ed={ed} token={token} /><ContactSection ed={ed} /></>}
            {activeTab === 'photos' && (ed.canEdit ? <CustomiseSection ed={ed} token={token} part="photos" /> : <LockedNote name={t.name} />)}
            {activeTab === 'style' && (ed.canEdit ? <><AppearanceSection ed={ed} /><CustomiseSection ed={ed} token={token} part="settings" /><ResetLook ed={ed} /></> : <LockedNote name={t.name} />)}
            {activeTab === 'stats' && (ed.canEdit ? <StatsSection ed={ed} /> : <LockedNote name={t.name} />)}
            {activeTab === 'showcase' && t.showcase && (ed.canEdit
                ? <><ShowcaseSection state={showcase} token={token} templateKey={t.key} label={t.showcase.label} detailLabel={t.showcase.detail_label} defaultCta={t.showcase.default_cta} onPreview={() => { setPreviewPage('showcase'); setShowPreview(true); }} linkState={showcaseLinkState} onAddLink={addShowcaseLink} buttons={templateLinks.filter((l) => l.kind === 'showcase').map((l) => ({ id: l.id, label: l.label }))} /><PageButtonSettings ed={ed} /></>
                : <LockedNote name={t.name} />)}
            {activeTab === 'links' && (ed.canEdit ? <LinksSection ed={ed} token={token} onManageShowcase={t.showcase ? () => changeTab('showcase') : undefined} /> : <LockedNote name={t.name} />)}
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F1F0F8] text-[#111111] font-sans">
            <div className="mx-auto max-w-[1400px] lg:grid lg:grid-cols-[minmax(440px,540px)_1fr] lg:gap-8 lg:px-8">
                <div className="flex flex-col min-h-screen lg:py-6">
                    <header className="px-4 pt-4 pb-3 lg:px-0 sticky top-0 z-30 bg-[#F1F0F8]/95 backdrop-blur">
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={() => (activeTab === 'hub' ? cancel() : changeTab('hub'))} aria-label={activeTab === 'hub' ? 'Back to my cards' : 'Back to all steps'} className="w-11 h-11 rounded-full bg-white border border-[#E5E0F2] flex items-center justify-center cursor-pointer"><ArrowLeft size={19} /></button>
                            <div className="flex-1 min-w-0">
                                <h1 className="text-[20px] font-extrabold leading-tight truncate">{activeStep ? activeStep.title : 'Edit your card'}</h1>
                                <p className="text-[12.5px] text-[#6B6560] truncate">{activeStep ? 'Back to all steps' : `${ed.draft.profile.name || 'Your card'} · ${t.name}`}{ed.dirty ? ' · unsaved changes' : ''}</p>
                            </div>
                            <button type="button" onClick={() => setShowPreview(true)} className="lg:hidden h-11 px-4 rounded-full bg-[#5B2FD0] text-white text-[14px] font-bold flex items-center gap-1.5 cursor-pointer"><Eye size={16} />Preview</button>
                        </div>
                    </header>
                    <div className="flex-1 px-4 pb-6 lg:px-0">
                        {draftReady && draftTemplate && (
                            <div className="mb-4 rounded-2xl border border-[#C9BFF0] bg-[#F7F4FF] p-4" role="status">
                                <p className="text-[14px] font-bold text-[#2B1A66]">{draftTemplate.name} is ready to publish</p>
                                <p className="text-[13px] text-[#4A3F73] mt-0.5">You saved {draftTemplate.name} as a draft earlier. Your public card still shows {published?.name ?? 'its current design'} until you choose to publish.</p>
                                <div className="flex gap-2.5 mt-3">
                                    <button type="button" onClick={() => { ed.update((d) => { d.selected = draftTemplate.key; }); setConfirmPublish(true); }} className="h-10 px-4 rounded-lg bg-[#5B2FD0] text-white text-[13.5px] font-bold cursor-pointer">Review and publish</button>
                                    <button type="button" onClick={() => setDismissedDraft(true)} className="h-10 px-3 text-[13.5px] font-semibold text-[#4B22B5] cursor-pointer">Not now</button>
                                </div>
                            </div>
                        )}
                        {panel}
                    </div>

                    {(ed.dirty || notice || !ed.canEdit) && <div className="sticky bottom-0 bg-[#F1F0F8]/95 backdrop-blur border-t border-[#E0DAF0] lg:border-0 px-4 py-3 lg:px-0 z-20 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                        {notice && (
                            <div role="status" className={`mb-2 rounded-xl px-3 py-2 text-[13px] flex items-start gap-2 ${notice.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
                                {notice.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}<span className="flex-1">{notice.text}</span>
                                <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="cursor-pointer"><X size={14} /></button>
                            </div>
                        )}
                        {!ed.canEdit ? (
                            <div className="flex gap-2.5">
                                <button type="button" onClick={() => ed.update((d) => { d.selected = previewBack; })} className="h-12 px-5 rounded-xl border border-[#C9BFF0] bg-white text-[#4B22B5] font-bold text-[14.5px] cursor-pointer">Back to {ed.byKey.get(previewBack)?.name}</button>
                                {(state === 'locked' || state === 'expired') && t.purchasable && <button type="button" onClick={() => setBuying(t)} className="flex-1 h-12 rounded-xl bg-[#5B2FD0] hover:bg-[#4B22B5] text-white font-bold text-[14.5px] cursor-pointer">{state === 'expired' ? 'Renew template' : 'Buy template'}</button>}
                            </div>
                        ) : (
                            <>
                                {ed.dirty && ed.problems.length > 0 && <ul className="mb-2 text-[12.5px] text-red-700 space-y-0.5" role="alert">{ed.problems.slice(0, 3).map((p) => <li key={p}>• {p}</li>)}</ul>}
                                <div className="flex gap-2.5">
                                    <button type="button" onClick={cancel} className="h-12 px-5 rounded-xl border border-[#DDD6CC] bg-white font-bold text-[14.5px] cursor-pointer">Discard</button>
                                    <button type="button" onClick={onSave} disabled={!ed.dirty || ed.problems.length > 0 || ed.saving} className="flex-1 h-12 rounded-xl bg-[#5B2FD0] hover:bg-[#4B22B5] text-white font-bold text-[15px] disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer">{ed.saving && <Loader2 size={17} className="animate-spin" />}{ed.saving ? 'Saving…' : 'Save changes'}</button>
                                </div>
                            </>
                        )}
                    </div>}
                </div>

                <aside className="hidden lg:block sticky top-0 h-screen py-6" aria-label="Live preview">
                    <PreviewPane card={previewCard} template={t} settings={ed.selectedSettings} token={token} fill page={previewPage} onPageChange={setPreviewPage} showcaseItems={showcase.items} />
                </aside>
            </div>

            {showPreview && (
                <div className="fixed inset-0 z-[900] bg-[#F1F0F8] flex flex-col p-3 lg:hidden" role="dialog" aria-modal="true" aria-label="Preview">
                    <div className="flex-1 min-h-0"><PreviewPane card={previewCard} template={t} settings={ed.selectedSettings} token={token} fill page={previewPage} onPageChange={setPreviewPage} showcaseItems={showcase.items} /></div>
                    <button type="button" onClick={() => setShowPreview(false)} className="mt-3 h-12 rounded-xl bg-[#5B2FD0] text-white font-bold cursor-pointer">Back to editing</button>
                </div>
            )}

            {confirmPublish && (
                <div className="fixed inset-0 z-[1000] bg-black/40 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-label="Publish template">
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
                        <h2 className="text-lg font-extrabold">Publish {t.name} on your card?</h2>
                        <p className="text-sm text-[#6B6560] mt-1 mb-5">Everyone who scans your QR code or taps your NFC card will see {t.name} instead of {published?.name ?? 'your current design'} straight away. Your {published?.name ?? 'previous'} settings stay saved, so you can switch back at any time.</p>
                        <div className="flex gap-2.5"><button onClick={() => setConfirmPublish(false)} className="flex-1 h-11 rounded-xl border border-[#DDD6CC] font-bold cursor-pointer">Not yet</button><button onClick={() => void doSave(true)} className="flex-1 h-11 rounded-xl bg-[#5B2FD0] text-white font-bold cursor-pointer">Publish</button></div>
                    </div>
                </div>
            )}

            {confirmCancel && (
                <div className="fixed inset-0 z-[1000] bg-black/40 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-label="Discard changes">
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
                        <h2 className="text-lg font-extrabold">Discard your changes?</h2>
                        <p className="text-sm text-[#6B6560] mt-1 mb-5">What you changed since the last save will be lost.</p>
                        <div className="flex gap-2.5"><button onClick={() => setConfirmCancel(false)} className="flex-1 h-11 rounded-xl border border-[#DDD6CC] font-bold cursor-pointer">Keep editing</button><button onClick={() => { ed.reset(); router.push('/profile'); }} className="flex-1 h-11 rounded-xl bg-red-600 text-white font-bold cursor-pointer">Discard</button></div>
                    </div>
                </div>
            )}

            {buying && ed.catalog && (
                <PurchaseDialog template={buying} dummyPayments={ed.catalog.dummy_payments} onClose={() => setBuying(null)}
                    onPaid={async (message) => { setBuying(null); setNotice({ ok: true, text: message }); await ed.refreshCatalog(); }} />
            )}
        </div>
    );
}

function LockedNote({ name }: { name: string }) {
    return <div className="bg-white rounded-2xl border border-[#E5E0F2] p-5 text-[13.5px] text-[#3A352F]">You are previewing <strong>{name}</strong>. Unlock it on the Template tab to change its colours, photos and links.</div>;
}

