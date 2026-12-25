'use client';

import { ArrowUpRight, ImageIcon, Share2, UserPlus } from 'lucide-react';
import { readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import LinkIcon from '../LinkIcon';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

/**
 * Breeze: a wide cover photo with a curved bottom edge, a round profile photo that overlaps it, contact icons,
 * Save Contact / Share, and the customer's links (including the menu or showcase page).
 * Mobile is one column; from the container width of 48rem the profile sits on the left and the buttons on the right.
 */
export default function BreezeRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const location = shownText(card.location, preview, 'Your location');
    const icons = contactIcons(card);
    const initial = (card.name || '').trim().charAt(0).toUpperCase();
    const cover = design.images.cover;

    return (
        <main className="flex-1 w-full" style={{ backgroundColor: background, color: text }}>
            <div className="mx-auto w-full max-w-[460px] @3xl:max-w-[1100px] flex flex-col min-h-full">
                <div className="relative">
                    <div className="aspect-[16/9] @3xl:aspect-[16/5] w-full overflow-hidden" style={{ background: `linear-gradient(135deg, ${accent}, ${background})` }}>
                        {cover ? <Photo src={cover} alt="" className="w-full h-full" /> : preview && (
                            <div className="w-full h-full flex items-center justify-center" style={{ color: `${background}CC` }} aria-hidden><ImageIcon size={36} /></div>
                        )}
                    </div>
                    <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute left-0 right-0 -bottom-px w-full h-8 @3xl:h-14" aria-hidden>
                        <path d="M0 40V24C50 6 110 4 190 20s150 14 210-6v26z" fill={background} />
                    </svg>
                </div>

                <div className="relative z-10 px-5 @3xl:px-10 pb-8 -mt-16 @3xl:-mt-28 @3xl:grid @3xl:grid-cols-2 @3xl:gap-12 flex-1">
                    <div className="flex flex-col items-center @3xl:items-start text-center @3xl:text-left">
                        <div className="w-32 h-32 @3xl:w-52 @3xl:h-52 rounded-full overflow-hidden shrink-0 flex items-center justify-center" style={{ border: `3px solid ${accent}`, boxShadow: `0 0 0 4px ${background}`, background: `linear-gradient(${accent}1A, ${accent}1A), ${background}` }}>
                            {card.photo_url ? (
                                <Photo src={card.photo_url} alt={name || 'Profile photo'} className="w-full h-full" />
                            ) : preview ? (
                                <ImageIcon size={32} style={{ color: `${accent}80` }} aria-hidden />
                            ) : (
                                <span className="text-5xl @3xl:text-7xl font-extrabold select-none" style={{ color: accent }}>{initial || 'M'}</span>
                            )}
                        </div>
                        <h1 className="text-[30px] @3xl:text-[46px] font-extrabold mt-4 leading-tight break-words max-w-full" style={{ color: accent }}>{name || 'Digital Profile'}</h1>
                        {role && <p className="text-[15px] @3xl:text-[22px] font-semibold mt-1 break-words max-w-full">{role}</p>}
                        {location && <p className="text-[14px] @3xl:text-[19px] mt-2 flex items-center gap-1.5 break-words"><LinkIcon name="map" size={16} />{location}</p>}
                        {icons.length > 0 && (
                            <div className="flex gap-7 mt-5 mb-6 @3xl:mb-2" style={{ color: accent }}>
                                {icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label} className="p-1">{i.icon}</a>)}
                            </div>
                        )}
                    </div>
                    <div className="space-y-3 mt-2 @3xl:mt-16 @3xl:self-start">
                        <div className="flex gap-3">
                            <button type="button" onClick={actions.saveContact} className="flex-1 h-14 rounded-xl font-bold text-[15.5px] flex items-center justify-center gap-2 cursor-pointer" style={{ backgroundColor: accent, color: readableOn(accent) }}><UserPlus size={19} />Save Contact</button>
                            <button type="button" onClick={actions.share} aria-label="Share Card" className="w-14 h-14 rounded-xl bg-white flex items-center justify-center cursor-pointer shadow-sm" style={{ color: accent }}><Share2 size={19} /></button>
                        </div>
                        {linksToShow(design.links, preview).map((l) => (
                            <LinkAnchor key={l.id} link={l} className="flex items-center gap-4 bg-white rounded-xl px-4 h-14 font-bold text-[15.5px] shadow-[0_1px_6px_rgba(10,42,107,0.08)]" style={{ color: accent }}>
                                <LinkIcon name={l.icon} size={22} /><span className="flex-1 truncate">{l.label}</span><ArrowUpRight size={18} />
                            </LinkAnchor>
                        ))}
                    </div>
                </div>
                <ProfileFooter className="pb-6 pt-4" />
            </div>
        </main>
    );
}
