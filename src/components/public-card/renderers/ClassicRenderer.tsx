'use client';

import { ChevronRight, Globe, Mail, MapPin, Phone, Share2, UserPlus } from 'lucide-react';
import { IconInstagram } from '@/components/BrandIcons';
import { legibleOn, readableOn, tint, mix } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import { contactItems, type ContactItem } from '../contactItems';
import { shownText } from './shared';
import type { RendererProps } from './types';

const ICONS: Record<ContactItem['kind'], typeof Phone> = { phone: Phone, email: Mail, website: Globe, location: MapPin, instagram: IconInstagram as unknown as typeof Phone };

/** The accent Classic has when the customer has chosen no colour. It means "the original look" (mirrors the backend registry). */
export const CLASSIC_DEFAULT_ACCENT = '#111111';

/** The original Classic look: warm page, photo ring, black Save Contact. Every card without a saved colour keeps showing it. */
function ClassicOriginal({ card, actions, preview }: RendererProps) {
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const items = contactItems(card);
    return (
        <main className="flex-1 w-full" style={{ backgroundColor: '#FAF6F0', color: '#111111' }}>
            <div className="w-full max-w-[430px] @3xl:max-w-[460px] mx-auto px-6 pt-12 pb-10 flex flex-col items-center min-h-full">
                <div className="relative mb-5 flex flex-col items-center">
                    <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full p-1 bg-gradient-to-b from-[#F3E6D7] to-[#E5D5C4] shadow-[0_12px_30px_rgba(0,0,0,0.06)] border border-[#E0D2C2] flex items-center justify-center">
                        {card.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element -- remote customer photo
                            <img src={card.photo_url} alt={card.name || 'Profile photo'} className="w-full h-full rounded-full object-cover" />
                        ) : (
                            <div className="w-full h-full rounded-full bg-[#EFE7DC] flex items-center justify-center text-[#7A746E] text-4xl font-extrabold select-none">{name ? name.charAt(0).toUpperCase() : 'M'}</div>
                        )}
                    </div>
                </div>
                <div className="w-full text-center mb-8">
                    <h1 className="text-[25px] sm:text-[27px] font-extrabold text-[#111111] tracking-tight leading-tight break-words">{name || 'Digital Profile'}</h1>
                    {role && <p className="text-[14.5px] font-medium text-[#7A746E] mt-1">{role}</p>}
                    <div className="w-12 h-[1.5px] bg-[#D8D0C5] rounded-full mx-auto mt-3" />
                </div>
                <ul className="w-full space-y-3.5 mb-8">
                    {items.map((item) => {
                        const Icon = ICONS[item.kind];
                        return (
                            <li key={item.kind}>
                                <a href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="w-full bg-[#FCFAF7] border border-[#E8E1D8] hover:border-[#D6CCC1] rounded-[22px] min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all active:scale-[0.99] group">
                                    <span className="w-10 h-10 rounded-full bg-[#F5ECE3] flex items-center justify-center shrink-0 text-[#2B2724]"><Icon size={18} /></span>
                                    <span className="flex-1 text-[14.5px] font-semibold text-[#1C1917] truncate text-left">{item.label}</span>
                                    <ChevronRight size={18} className="text-[#A8A096] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                                </a>
                            </li>
                        );
                    })}
                    {preview && items.length === 0 && <li className="text-center text-[13px] opacity-50 py-4">Add a phone number, e-mail or website to show contact rows.</li>}
                </ul>
                <div className="w-full space-y-3.5 mb-8">
                    <button type="button" onClick={actions.share} className="w-full h-14 rounded-full border border-[#DCD3C7] bg-[#FAF5EE] hover:bg-[#F2EAE0] text-[#1C1917] font-bold text-[13px] tracking-wider uppercase flex items-center justify-center gap-2.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer">
                        <Share2 size={17} />Share Card
                    </button>
                    <button type="button" onClick={actions.saveContact} className="w-full h-14 rounded-full bg-[#111111] hover:bg-black text-[#FAF5EE] font-bold text-[15px] flex items-center justify-center gap-2.5 transition-all shadow-xl shadow-black/15 active:scale-[0.98] cursor-pointer">
                        <UserPlus size={19} />Save Contact
                    </button>
                </div>
                <ProfileFooter className="mt-auto" />
            </div>
        </main>
    );
}

/** The Classic template. Default: the original look. With a chosen accent colour: the whole card takes that colour. */
export default function ClassicRenderer(props: RendererProps) {
    const chosen = props.design.theme.accent;
    if (!chosen || chosen.toLowerCase() === CLASSIC_DEFAULT_ACCENT) return <ClassicOriginal {...props} />;
    return <ClassicTinted {...props} />;
}

function ClassicTinted({ card, design, actions, preview }: RendererProps) {
    const accent = design.theme.accent || '#5B2FD0';
    const page = tint(accent, 0.07);
    const soft = mix(page, accent, 0.18);
    const ink = '#17141F';
    const accentText = legibleOn(accent, '#FFFFFF');
    const name = shownText(card.name, preview, 'Your name');
    const items = contactItems(card);

    return (
        <main className="flex-1 w-full" style={{ backgroundColor: page, color: ink }}>
            <div className="mx-auto w-full max-w-[430px] @3xl:max-w-[460px] px-5 pt-10 pb-8 flex flex-col items-center min-h-full">
                {card.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote customer photo
                    <img src={card.photo_url} alt={card.name || 'Profile photo'} className="w-28 h-28 rounded-full object-cover shadow-[0_8px_24px_rgba(0,0,0,0.08)]" style={{ boxShadow: `0 0 0 4px ${soft}` }} />
                ) : (
                    <div className="w-28 h-28 rounded-full flex items-center justify-center text-5xl font-extrabold select-none" style={{ backgroundColor: soft, color: accentText }}>
                        {name ? name.charAt(0).toUpperCase() : 'M'}
                    </div>
                )}

                <div className="w-full text-center mt-5 mb-6">
                    <h1 className="text-[26px] font-extrabold tracking-tight leading-tight break-words">{name || 'Digital Profile'}</h1>
                    {shownText(card.role, preview, 'Your role') && <p className="text-[14.5px] font-medium mt-1 opacity-75">{shownText(card.role, preview, 'Your role')}</p>}
                </div>

                <ul className="w-full space-y-3 mb-7">
                    {items.map((item) => {
                        const Icon = ICONS[item.kind];
                        return (
                            <li key={item.kind}>
                                <a href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="w-full bg-white rounded-full min-h-[56px] px-3 py-2 flex items-center gap-3 shadow-[0_2px_10px_rgba(60,30,120,0.06)] border border-white transition active:scale-[0.99]">
                                    <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: soft, color: accentText }}><Icon size={18} /></span>
                                    <span className="flex-1 text-[14.5px] font-semibold truncate text-left">{item.label}</span>
                                    <ChevronRight size={18} className="shrink-0 opacity-50 mr-1" />
                                </a>
                            </li>
                        );
                    })}
                    {preview && items.length === 0 && <li className="text-center text-[13px] opacity-50 py-4">Add a phone number, e-mail or website to show contact rows.</li>}
                </ul>

                <div className="w-full space-y-3 mb-7">
                    <button type="button" onClick={actions.share} className="w-full h-13 py-3.5 rounded-full bg-white/60 font-bold text-[14px] flex items-center justify-center gap-2.5 transition active:scale-[0.98] cursor-pointer" style={{ border: `1.5px solid ${accentText}`, color: accentText }}>
                        <Share2 size={17} />Share Card
                    </button>
                    <button type="button" onClick={actions.saveContact} className="w-full py-3.5 rounded-full font-bold text-[15px] flex items-center justify-center gap-2.5 shadow-lg transition active:scale-[0.98] cursor-pointer" style={{ backgroundColor: accent, color: readableOn(accent), boxShadow: `0 10px 24px ${mix(page, accent, 0.35)}` }}>
                        <UserPlus size={19} />Save Contact
                    </button>
                </div>
                <ProfileFooter className="mt-auto" />
            </div>
        </main>
    );
}
