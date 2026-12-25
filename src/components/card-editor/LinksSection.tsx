'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ImagePlus, Link2, Plus, Trash2 } from 'lucide-react';
import { blankLink, checkLink } from '@/lib/cardLinks';
import { LINK_ICONS, type CardLink } from '@/types/card-design.types';
import LinkIcon from '../public-card/LinkIcon';
import Field, { inputClass, Section, Toggle } from './Field';
import ImageField from './ImageField';
import ButtonTextStyle from './ButtonTextStyle';
import { readableOn } from '@/lib/colour';
import type { CardEditorState } from './useCardEditor';

const ICON_NAMES: Record<string, string> = { link: 'Link', menu: 'Menu', map: 'Directions', whatsapp: 'WhatsApp', phone: 'Phone', mail: 'E-mail', instagram: 'Instagram', youtube: 'YouTube', spotify: 'Spotify', calendar: 'Booking', briefcase: 'Work', globe: 'Website', shop: 'Shop', facebook: 'Facebook', linkedin: 'LinkedIn', behance: 'Behance' };

/** The photo shape the template shows beside a link button. */
export const LINK_PHOTO_ASPECT = '4:3';

function LinkForm({ link, onChange, onDelete, onDone, ed, token, onManageShowcase }: { link: CardLink; onChange: (l: CardLink) => void; onDelete: () => void; onDone: () => void; ed: CardEditorState; token: string; onManageShowcase?: () => void }) {
    const t = ed.selectedTemplate!;
    const [confirmDelete, setConfirmDelete] = useState(false);
    const problem = checkLink(link);
    const showErrors = link.label.length > 0 || link.url.length > 0;
    return (
        <div className="mt-3 pt-4 border-t border-[#EEE9F8] space-y-4">
            {t.link_images && (
                <ImageField label="Button photo" help="Shown on this button on your card. You will frame it next." aspect={LINK_PHOTO_ASPECT} value={link.image} token={token} slot="link_image" templateKey={t.key} onChange={(url) => onChange({ ...link, image: url ?? undefined })} />
            )}
            <Field label="Button text" htmlFor={`ll-${link.id}`} error={showErrors && !link.label.trim() ? 'Give the button a name.' : null}>
                <input id={`ll-${link.id}`} className={inputClass} value={link.label} maxLength={40} placeholder="View projects" onChange={(e) => onChange({ ...link, label: e.target.value })} />
            </Field>
            {t.link_images && <ButtonTextStyle link={link} defaultColour={readableOn(({ ...t.default_theme, ...ed.selectedSettings.theme }).accent ?? '#4A4A22')} onChange={onChange} />}
            <Field label="When tapped, open">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Link destination">
                    {t.showcase && (
                        <button type="button" role="radio" aria-checked={link.kind === 'showcase'} onClick={() => onChange({ ...link, kind: 'showcase' })} className={`text-left rounded-xl border p-3 cursor-pointer ${link.kind === 'showcase' ? 'border-[#5B2FD0] bg-[#F7F4FF]' : 'border-[#DDD6CC] bg-white'}`}>
                            <span className="block text-[14px] font-bold">My {t.showcase.label.toLowerCase()} page</span><span className="block text-[12.5px] text-[#6B6560]">A page on this card</span>
                        </button>
                    )}
                    <button type="button" role="radio" aria-checked={link.kind === 'external'} onClick={() => onChange({ ...link, kind: 'external' })} className={`text-left rounded-xl border p-3 cursor-pointer ${link.kind === 'external' ? 'border-[#5B2FD0] bg-[#F7F4FF]' : 'border-[#DDD6CC] bg-white'}`}>
                        <span className="block text-[14px] font-bold">A web address</span><span className="block text-[12.5px] text-[#6B6560]">Website, WhatsApp, map, phone</span>
                    </button>
                </div>
            </Field>
            {link.kind === 'external' ? (
                <Field label="Web address" htmlFor={`lu-${link.id}`} hint="For WhatsApp use https://wa.me/ and your number with country code." error={showErrors && link.url ? checkLink({ ...link, label: 'x' }) : null}>
                    <input id={`lu-${link.id}`} className={inputClass} value={link.url} inputMode="url" placeholder="https://example.com/menu" onChange={(e) => onChange({ ...link, url: e.target.value })} />
                </Field>
            ) : (
                <div className="space-y-3">
                    {onManageShowcase && <button type="button" onClick={onManageShowcase} className="w-full h-11 rounded-xl bg-[#F1ECFF] text-[#4B22B5] font-bold text-[14px] cursor-pointer">Manage my {t.showcase?.label.toLowerCase()}</button>}
                    {t.renderer_ready
                        ? <p className="text-[12.5px] rounded-lg bg-emerald-50 text-emerald-900 px-3 py-2">It shows on your card once the page has at least one visible item, so nobody opens an empty page.</p>
                        : <p className="text-[12.5px] rounded-lg bg-amber-50 text-amber-900 px-3 py-2">This template is not released yet, so this button is saved but <strong>not shown on your card</strong>.</p>}
                </div>
            )}
            <details className="rounded-xl border border-[#E5E0F2] px-3.5 py-2.5">
                <summary className="text-[13.5px] font-bold cursor-pointer flex items-center gap-2"><LinkIcon name={link.icon} size={16} />Icon: {ICON_NAMES[link.icon]}</summary>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 mt-3" role="radiogroup" aria-label="Icon">
                    {LINK_ICONS.map((icon) => (
                        <button key={icon} type="button" role="radio" aria-checked={link.icon === icon} aria-label={ICON_NAMES[icon]} title={ICON_NAMES[icon]} onClick={() => onChange({ ...link, icon })} className={`h-11 rounded-lg flex items-center justify-center border cursor-pointer ${link.icon === icon ? 'bg-[#EFE9FF] border-[#5B2FD0] text-[#4B22B5]' : 'bg-white border-[#DDD6CC] text-[#3A352F]'}`}><LinkIcon name={icon} size={18} /></button>
                    ))}
                </div>
            </details>
            <Toggle label="Show on my card" checked={link.visible} onChange={(v) => onChange({ ...link, visible: v })} hint="Turn off to hide it without deleting." />
            <div className="flex items-center gap-3">
                <button type="button" onClick={onDone} disabled={Boolean(problem)} className="flex-1 h-12 rounded-xl bg-[#5B2FD0] text-white text-[15px] font-bold disabled:opacity-40 cursor-pointer">Done</button>
                {confirmDelete ? (
                    <span className="flex items-center gap-3 text-[13px]" role="alertdialog" aria-label="Confirm delete">
                        <button type="button" onClick={onDelete} className="font-bold text-red-700 cursor-pointer">Yes, delete</button>
                        <button type="button" onClick={() => setConfirmDelete(false)} className="font-semibold cursor-pointer">Keep</button>
                    </span>
                ) : (
                    <button type="button" aria-label="Delete this button" onClick={() => setConfirmDelete(true)} className="h-12 px-4 rounded-xl text-[13.5px] font-semibold text-[#6B6560] hover:text-red-600 flex items-center gap-1.5 cursor-pointer"><Trash2 size={15} />Delete</button>
                )}
            </div>
        </div>
    );
}

/** Add, edit, hide, delete and reorder the template's buttons. Tap a button to edit it; the arrows reorder (works on touch too). */
export default function LinksSection({ ed, token, onManageShowcase }: { ed: CardEditorState; token: string; onManageShowcase?: () => void }) {
    const t = ed.selectedTemplate;
    const [editing, setEditing] = useState<string | null>(null);
    if (!t || !ed.draft) return null;

    if (!t.capabilities.includes('custom_links')) {
        return (
            <Section title="Buttons and links">
                <div className="flex items-start gap-3 text-[13.5px] text-[#3A352F]"><Link2 size={18} className="mt-0.5 shrink-0" /><p>Your phone, e-mail, website, location and Instagram already appear on every template. <strong>Extra buttons</strong> (a menu, bookings, WhatsApp, music and more) are part of the premium templates. Pick one on the Template step to add yours.</p></div>
            </Section>
        );
    }

    const links = ed.selectedSettings.links;
    const rules = ed.catalog!.link_rules;
    const photos = Boolean(t.link_images);
    const setLinks = (fn: (l: CardLink[]) => CardLink[]) => ed.update((d) => { d.settings[t.key].links = fn(d.settings[t.key].links); });
    const move = (from: number, to: number) => setLinks((l) => { if (to < 0 || to >= l.length || from === to) return l; const n = [...l]; n.splice(to, 0, n.splice(from, 1)[0]); return n; });
    const add = () => { const link = blankLink(); setLinks((l) => [...l, link]); setEditing(link.id); };

    return (
        <Section title={photos ? 'Photo buttons' : 'Buttons and links'} description={photos ? `Each button on your ${t.name} card can have its own photo, name and link. Tap one to change it. Up to ${rules.max_links}.` : `Tap a button to change it. Up to ${rules.max_links}. Hidden buttons stay saved.`}>
            <ul className="space-y-3">
                {links.map((link, i) => {
                    const open = editing === link.id;
                    const problem = checkLink(link);
                    return (
                        <li key={link.id} className={`rounded-2xl border bg-white p-3 ${open ? 'border-[#B9A8EC] shadow-sm' : 'border-[#E5E0F2]'}`}>
                            <div className="flex items-center gap-3">
                                <button type="button" onClick={() => setEditing(open ? null : link.id)} aria-expanded={open} aria-label={`Edit ${link.label || 'new button'}`} className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer">
                                    {photos && (
                                        <span className="w-[72px] h-[54px] rounded-lg overflow-hidden bg-[#F4F0EA] border border-[#E5DFD4] flex items-center justify-center shrink-0">
                                            {link.image ? (
                                                // eslint-disable-next-line @next/next/no-img-element -- remote customer photo
                                                <img src={link.image} alt="" className="w-full h-full object-cover" />
                                            ) : <span className="flex flex-col items-center text-[10.5px] font-bold text-[#6B6560]"><ImagePlus size={16} />Add photo</span>}
                                        </span>
                                    )}
                                    {!photos && <span className="w-9 h-9 rounded-lg bg-[#F4F0EA] flex items-center justify-center shrink-0"><LinkIcon name={link.icon} size={17} /></span>}
                                    <span className="min-w-0 flex-1">
                                        <span className={`block text-[15px] font-bold truncate ${link.visible ? '' : 'text-[#A39B91]'}`}>{link.label || 'New button'}</span>
                                        <span className="block text-[12.5px] text-[#6B6560] truncate">{link.kind === 'showcase' ? `Opens your ${t.showcase?.label.toLowerCase() ?? 'showcase'} page` : link.url || 'No address yet'}{!link.visible && ' · hidden'}</span>
                                    </span>
                                    <ChevronDown size={18} className={`text-[#8E877F] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                                </button>
                                <div className="flex flex-col shrink-0">
                                    <button type="button" aria-label={`Move ${link.label || 'button'} up`} disabled={i === 0} onClick={() => move(i, i - 1)} className="w-9 h-7 rounded-md text-[#6B6560] disabled:opacity-25 flex items-center justify-center cursor-pointer"><ArrowUp size={16} /></button>
                                    <button type="button" aria-label={`Move ${link.label || 'button'} down`} disabled={i === links.length - 1} onClick={() => move(i, i + 1)} className="w-9 h-7 rounded-md text-[#6B6560] disabled:opacity-25 flex items-center justify-center cursor-pointer"><ArrowDown size={16} /></button>
                                </div>
                            </div>
                            {problem && !open && <p className="text-[12.5px] text-red-600 mt-2">{problem}</p>}
                            {open && <LinkForm link={link} ed={ed} token={token} onManageShowcase={onManageShowcase} onChange={(next) => setLinks((l) => l.map((x) => (x.id === link.id ? next : x)))} onDelete={() => { setLinks((l) => l.filter((x) => x.id !== link.id)); setEditing(null); }} onDone={() => setEditing(null)} />}
                        </li>
                    );
                })}
            </ul>
            {links.length === 0 && <p className="text-[13.5px] text-[#6B6560]">No buttons yet. Add your menu, bookings, WhatsApp or anything else you want one tap away.</p>}
            <button type="button" onClick={add} disabled={links.length >= rules.max_links} className="w-full h-12 rounded-xl border-2 border-dashed border-[#B9A8EC] text-[#4B22B5] text-[15px] font-bold flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"><Plus size={17} />Add a button</button>
        </Section>
    );
}
