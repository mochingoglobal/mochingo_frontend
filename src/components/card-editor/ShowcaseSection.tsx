'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, ImageIcon, Loader2, Plus, Trash2 } from 'lucide-react';
import { cardApiError, cardStudioApi } from '@/lib/cardStudioApi';
import { checkImageFile, IMAGE_TYPES } from '@/lib/imageUpload';
import { checkLinkUrl } from '@/lib/cardLinks';
import ImageCropDialog from './ImageCropDialog';
import type { OwnerShowcaseItem } from '@/types/card-showcase.types';
import Field, { inputClass, Section, Toggle } from './Field';
import type { ShowcaseState } from './useShowcase';

interface Draft { link_id: string; title: string; category: string; price: string; description: string; images: string[]; visible: boolean; featured: boolean; enquiry_label: string; enquiry_url: string }

const blank: Draft = { link_id: '', title: '', category: '', price: '', description: '', images: [], visible: true, featured: false, enquiry_label: '', enquiry_url: '' };
const toDraft = (i: OwnerShowcaseItem): Draft => ({ link_id: i.link_id ?? '', title: i.title, category: i.category, price: i.price, description: i.description, images: i.images, visible: i.visible, featured: i.featured, enquiry_label: i.enquiry_label, enquiry_url: i.enquiry_url });

/** Photos of one item: upload, replace, remove and reorder (the first is the cover shown in lists). */
function Photos({ images, max, token, templateKey, onChange }: { images: string[]; max: number; token: string; templateKey: string; onChange: (v: string[]) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const replacing = useRef<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [file, setFile] = useState<File | null>(null);
    const pick = (f?: File) => {
        if (input.current) input.current.value = '';
        if (!f) return;
        const problem = checkImageFile(f);
        setError(problem);
        if (!problem) setFile(f);
    };
    const upload = async (blob: Blob) => {
        setBusy(true);
        try {
            const url = await cardStudioApi.uploadImage(token, 'showcase_image', templateKey, blob);
            const at = replacing.current;
            onChange(at === null ? [...images, url] : images.map((u, i) => (i === at ? url : u)));
            setError(null);
        } catch (err) {
            setError(cardApiError(err, 'We could not upload this photo. Please try again.'));
        } finally {
            setBusy(false);
            replacing.current = null;
            setFile(null);
        }
    };
    const choose = (at: number | null) => { replacing.current = at; input.current?.click(); };
    const move = (from: number, to: number) => { if (to < 0 || to >= images.length) return; const n = [...images]; n.splice(to, 0, n.splice(from, 1)[0]); onChange(n); };

    return (
        <div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {images.map((src, i) => (
                    <div key={src} className="relative rounded-xl overflow-hidden border border-[#DDD6CC] bg-[#F4F0EA] aspect-[4/3] group">
                        {/* eslint-disable-next-line @next/next/no-img-element -- remote customer photo */}
                        <img src={src} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                        {i === 0 && <span className="absolute top-1 left-1 text-[10px] font-bold bg-white/90 rounded px-1.5 py-0.5">Cover</span>}
                        <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 text-white">
                            <button type="button" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)} className="w-7 h-7 flex items-center justify-center disabled:opacity-30 cursor-pointer"><ArrowLeft size={13} /></button>
                            <button type="button" aria-label={`Replace photo ${i + 1}`} disabled={busy} onClick={() => choose(i)} className="text-[10.5px] font-bold px-1 cursor-pointer">Replace</button>
                            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(images.filter((_, n) => n !== i))} className="w-7 h-7 flex items-center justify-center cursor-pointer"><Trash2 size={13} /></button>
                            <button type="button" aria-label={`Move photo ${i + 1} later`} disabled={i === images.length - 1} onClick={() => move(i, i + 1)} className="w-7 h-7 flex items-center justify-center disabled:opacity-30 cursor-pointer"><ArrowRight size={13} /></button>
                        </div>
                    </div>
                ))}
                {images.length < max && (
                    <button type="button" disabled={busy} onClick={() => choose(null)} className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#C9BFF0] bg-[#F7F4FF] text-[#4B22B5] flex flex-col items-center justify-center gap-1 text-[12.5px] font-bold disabled:opacity-60 cursor-pointer">
                        {busy ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
                        {busy ? 'Uploading…' : images.length ? 'Add photo' : 'Upload photo'}
                        {!busy && <span className="text-[10.5px] font-medium text-[#6B6560]">JPG or PNG</span>}
                    </button>
                )}
            </div>
            <p className="text-[12px] text-[#6B6560] mt-2">{images.length} of {max} photos. The first photo is the cover.</p>
            {error && <p role="alert" className="text-[12px] text-red-600 mt-1">{error}</p>}
            <input ref={input} type="file" accept={IMAGE_TYPES.join(',')} className="hidden" aria-label="Choose a photo" onChange={(e) => pick(e.target.files?.[0])} />
            {file && <ImageCropDialog file={file} aspect={4 / 3} title="Frame your photo" onCancel={() => { replacing.current = null; setFile(null); }} onDone={upload} />}
        </div>
    );
}

export interface ShowcaseButton { id: string; label: string }

function ItemForm({ item, state, token, templateKey, detailLabel, defaultCta, buttons, onClose }: { item: OwnerShowcaseItem | null; state: ShowcaseState; token: string; templateKey: string; detailLabel: string; defaultCta: string; buttons: ShowcaseButton[]; onClose: () => void }) {
    const [d, setD] = useState<Draft>(item ? toDraft(item) : blank);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const limits = state.data!.limits;
    const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
    const urlProblem = d.enquiry_url.trim() ? checkLinkUrl(d.enquiry_url) : null;
    const valid = d.title.trim().length > 0 && !urlProblem;

    const submit = async () => {
        setSaving(true);
        setError(null);
        try {
            if (item) await state.update(item.id, d);
            else await state.create(d);
            onClose();
        } catch (err) {
            setError(cardApiError(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Section title={item ? 'Edit item' : 'Add item'} description={undefined}>
            <button type="button" onClick={onClose} className="absolute right-5 top-5 text-[14px] font-bold text-[#4B22B5] cursor-pointer">Cancel</button>
            <Photos images={d.images} max={limits.max_images} token={token} templateKey={templateKey} onChange={(v) => set('images', v)} />
            {buttons.length > 1 && (
                <Field label="Show under which button?" hint="Visitors who tap a button only see the items you put under it.">
                    <div className="grid gap-2" role="radiogroup" aria-label="Show under which button">
                        {[{ id: '', label: 'Every button', sub: 'Visible whichever button they tap' }, ...buttons.map((b) => ({ id: b.id, label: b.label || 'Untitled button', sub: 'Only when this button is tapped' }))].map((o) => {
                            const on = d.link_id === o.id;
                            return (
                                <button key={o.id || 'all'} type="button" role="radio" aria-checked={on} onClick={() => set('link_id', o.id)} className={`flex items-center gap-3 text-left rounded-xl border px-3.5 py-3 cursor-pointer transition ${on ? 'border-[#5B2FD0] bg-[#F7F4FF] ring-2 ring-[#5B2FD0]/20' : 'border-[#DDD6CC] bg-white hover:border-[#B9A8EC]'}`}>
                                    <span className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'border-[#5B2FD0]' : 'border-[#BDB5AA]'}`}>{on && <span className="w-2.5 h-2.5 rounded-full bg-[#5B2FD0]" />}</span>
                                    <span className="min-w-0"><span className="block text-[14.5px] font-bold truncate">{o.label}</span><span className="block text-[12.5px] text-[#6B6560]">{o.sub}</span></span>
                                </button>
                            );
                        })}
                    </div>
                </Field>
            )}
            <Field label="Title" htmlFor="si-title" error={d.title.length > limits.title ? `At most ${limits.title} characters.` : null}>
                <input id="si-title" className={inputClass} value={d.title} placeholder="Enter a title" maxLength={limits.title + 10} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <Field label={detailLabel} hint="Both are optional.">
                <div className="grid grid-cols-[1fr_120px] gap-2.5">
                    <input aria-label="Category" className={inputClass} value={d.category} placeholder="Category" maxLength={limits.category + 5} onChange={(e) => set('category', e.target.value)} />
                    <input aria-label="Price" className={inputClass} value={d.price} placeholder="₹180" maxLength={limits.price + 5} onChange={(e) => set('price', e.target.value)} />
                </div>
            </Field>
            <Field label="Description" htmlFor="si-desc" error={d.description.length > limits.description ? `At most ${limits.description} characters.` : null}>
                <textarea id="si-desc" rows={4} className={`${inputClass} h-auto py-3 resize-y`} value={d.description} placeholder="Describe this item..." onChange={(e) => set('description', e.target.value)} />
            </Field>
            <details open={Boolean(item?.enquiry_url || d.enquiry_url)} className="rounded-xl border border-[#E5E0F2] px-3.5 py-2.5">
                <summary className="text-[13.5px] font-bold cursor-pointer">Enquiry button for this item</summary>
                <div className="space-y-3 mt-3">
                    <Field label="Button text" htmlFor="si-cl"><input id="si-cl" className={inputClass} value={d.enquiry_label} placeholder={defaultCta} maxLength={limits.enquiry_label + 5} onChange={(e) => set('enquiry_label', e.target.value)} /></Field>
                    <Field label="Opens" htmlFor="si-cu" hint="Leave empty to use your page's button, or WhatsApp on your phone number." error={urlProblem}><input id="si-cu" className={inputClass} inputMode="url" value={d.enquiry_url} placeholder="https://wa.me/919876543210" onChange={(e) => set('enquiry_url', e.target.value)} /></Field>
                </div>
            </details>
            <Toggle label="Show on page" checked={d.visible} onChange={(v) => set('visible', v)} />
            <Toggle label="Feature first" checked={d.featured} onChange={(v) => set('featured', v)} hint="Featured items appear at the top." />
            {error && <p role="alert" className="text-[13px] text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            <button type="button" onClick={() => void submit()} disabled={!valid || saving} className="w-full h-12 rounded-xl bg-[#5B2FD0] hover:bg-[#4B22B5] text-white font-bold text-[15px] disabled:opacity-45 flex items-center justify-center gap-2 cursor-pointer">
                {saving && <Loader2 size={17} className="animate-spin" />}{saving ? 'Saving…' : item ? 'Save item' : 'Add item'}
            </button>
            {item && (confirmDelete ? (
                <div className="flex items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-[13px]" role="alertdialog" aria-label="Confirm delete">
                    <span className="flex-1 text-red-800">Delete “{item.title}”? This cannot be undone.</span>
                    <button type="button" className="font-bold text-red-700 cursor-pointer" onClick={async () => { try { await state.remove(item.id); onClose(); } catch (err) { setError(cardApiError(err)); setConfirmDelete(false); } }}>Delete</button>
                    <button type="button" className="font-semibold cursor-pointer" onClick={() => setConfirmDelete(false)}>Keep</button>
                </div>
            ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="w-full text-[13.5px] font-semibold text-[#6B6560] hover:text-red-600 flex items-center justify-center gap-1.5 cursor-pointer"><Trash2 size={14} />Delete item</button>
            ))}
        </Section>
    );
}

/** Manage a template's showcase (menu, projects...): list, reorder, add, edit, hide, feature and delete. */
export default function ShowcaseSection({ state, token, templateKey, label, detailLabel, defaultCta, onPreview, linkState, onAddLink, buttons = [] }: { buttons?: ShowcaseButton[]; state: ShowcaseState; token: string; templateKey: string; label: string; detailLabel: string; defaultCta: string; onPreview: () => void; linkState: 'none' | 'hidden' | 'added'; onAddLink: () => void }) {
    const [editing, setEditing] = useState<OwnerShowcaseItem | 'new' | null>(null);
    // A half-made reorder belongs to the list it was made on: if the server list changes (add, delete, featured), it is dropped.
    const [draftOrder, setDraftOrder] = useState<{ base: string; ids: string[] } | null>(null);
    const [dragFrom, setDragFrom] = useState<number | null>(null);
    const [dragOver, setDragOver] = useState<number | null>(null);
    const [savingOrder, setSavingOrder] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const items = state.items;
    const serverIds = items.map((i) => i.id);
    const order = draftOrder && draftOrder.base === serverIds.join(',') ? draftOrder.ids : null;
    const setOrder = (ids: string[] | null) => setDraftOrder(ids ? { base: serverIds.join(','), ids } : null);
    const shown = order ? order.map((id) => items.find((i) => i.id === id)).filter((i): i is OwnerShowcaseItem => Boolean(i)) : items;
    const dirty = order !== null && order.join(',') !== serverIds.join(',');

    if (state.loading && !state.data) return <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-[#5B2FD0]" aria-label={`Loading your ${label.toLowerCase()}`} /></div>;
    if (!state.data) return <p className="bg-white rounded-2xl border border-[#E5E0F2] p-5 text-[13.5px] text-red-700" role="alert">{state.error ?? 'We could not load your items.'}</p>;
    const limits = state.data.limits;

    if (editing) {
        return (
            <div className="relative">
                <ItemForm key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? null : editing} state={state} token={token} templateKey={templateKey} detailLabel={detailLabel} defaultCta={defaultCta} buttons={buttons} onClose={() => setEditing(null)} />
            </div>
        );
    }

    const move = (from: number, to: number) => {
        if (to < 0 || to >= shown.length || from === to) return;
        const ids = shown.map((i) => i.id);
        ids.splice(to, 0, ids.splice(from, 1)[0]);
        setOrder(ids);
    };
    const saveOrder = async () => {
        if (!order) return;
        setSavingOrder(true);
        setError(null);
        try { await state.reorder(order); setOrder(null); } catch (err) { setError(cardApiError(err)); } finally { setSavingOrder(false); }
    };

    return (
        <Section title={label} description={`${items.length} of ${limits.max_items} items. Changes to items are saved straight away.`}>
            <button type="button" onClick={onPreview} className="absolute right-5 top-5 text-[14px] font-bold text-[#4B22B5] cursor-pointer">Preview</button>
            {linkState !== 'added' && (
                <div className="rounded-xl bg-[#F7F4FF] border border-[#DCD2F7] p-3.5 text-[13.5px] text-[#2B1A66]" role="status">
                    <p className="font-bold">{linkState === 'none' ? `Your card has no link to your ${label.toLowerCase()} yet` : `Your ${label.toLowerCase()} link is hidden`}</p>
                    <p className="mt-0.5 text-[#4A3F73]">{linkState === 'none' ? `Visitors reach your ${label.toLowerCase()} through a link on your card. Add it, then save your changes.` : 'It is saved but not shown. Show it from the Links tab.'}</p>
                    {linkState === 'none' && <button type="button" onClick={onAddLink} className="mt-2.5 h-10 px-4 rounded-lg bg-[#5B2FD0] text-white text-[13.5px] font-bold cursor-pointer">Add {label.toLowerCase()} link to my card</button>}
                </div>
            )}
            {shown.length > 1 && <p className="text-[13px] text-[#6B6560]">Drag to reorder, or use the arrows. Featured items always stay first.</p>}
            <ul className="divide-y divide-[#EEE9F8]">
                {shown.map((item, i) => (
                    <li key={item.id} draggable onDragStart={() => setDragFrom(i)} onDragOver={(e) => { e.preventDefault(); setDragOver(i); }} onDragEnd={() => { setDragFrom(null); setDragOver(null); }} onDrop={() => { if (dragFrom !== null) move(dragFrom, i); setDragFrom(null); setDragOver(null); }}
                        className={`flex items-center gap-3 py-3 ${dragOver === i && dragFrom !== null && dragFrom !== i ? 'bg-[#F7F4FF]' : ''} ${dragFrom === i ? 'opacity-50' : ''}`}>
                        <span className="cursor-grab text-[#A39B91] hidden sm:block" aria-hidden title="Drag to reorder"><GripVertical size={18} /></span>
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F4F0EA] flex items-center justify-center shrink-0">
                            {item.images[0] ? (
                                // eslint-disable-next-line @next/next/no-img-element -- remote customer photo
                                <img src={item.images[0]} alt="" className="w-full h-full object-cover" />
                            ) : <ImageIcon size={20} className="text-[#A39B91]" />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className={`font-bold text-[15px] truncate ${item.visible ? '' : 'text-[#A39B91]'}`}>{item.title}</p>
                            <p className={`text-[13px] ${item.featured ? 'text-[#5B2FD0] font-semibold' : 'text-[#6B6560]'}`}>{item.featured ? 'Featured' : item.visible ? 'Visible' : 'Hidden'}{item.featured && !item.visible ? ' · Hidden' : ''}</p>
                        </div>
                        <div className="flex items-center">
                            <button type="button" aria-label={`Move ${item.title} up`} disabled={i === 0} onClick={() => move(i, i - 1)} className="w-8 h-8 rounded-md text-[#6B6560] disabled:opacity-30 flex items-center justify-center cursor-pointer"><span aria-hidden>↑</span></button>
                            <button type="button" aria-label={`Move ${item.title} down`} disabled={i === shown.length - 1} onClick={() => move(i, i + 1)} className="w-8 h-8 rounded-md text-[#6B6560] disabled:opacity-30 flex items-center justify-center cursor-pointer"><span aria-hidden>↓</span></button>
                            <button type="button" onClick={() => setEditing(item)} aria-label={`Edit ${item.title}`} className="px-2 h-8 text-[14px] font-bold text-[#4B22B5] cursor-pointer">Edit</button>
                        </div>
                    </li>
                ))}
            </ul>
            {shown.length === 0 && <p className="text-[13.5px] text-[#6B6560]">Nothing here yet. Add your first item to start your {label.toLowerCase()}.</p>}
            {error && <p role="alert" className="text-[13px] text-red-600">{error}</p>}
            <button type="button" onClick={() => setEditing('new')} disabled={items.length >= limits.max_items} className="w-full h-12 rounded-xl bg-[#F1ECFF] text-[#4B22B5] font-bold text-[15px] flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"><Plus size={16} />Add item</button>
            {items.length >= limits.max_items && <p className="text-[12.5px] text-[#6B6560]">You have reached the limit of {limits.max_items} items.</p>}
            {dirty && (
                <button type="button" onClick={() => void saveOrder()} disabled={savingOrder} className="w-full h-12 rounded-xl bg-[#5B2FD0] hover:bg-[#4B22B5] text-white font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer">{savingOrder && <Loader2 size={17} className="animate-spin" />}Save order</button>
            )}
        </Section>
    );
}
