'use client';

import { Share2, UserPlus } from 'lucide-react';
import { fontJost, fontPlayfair } from '@/lib/cardFonts';
import { mix, readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText, statsToShow } from './shared';
import type { RendererProps } from './types';

/** The border behind the card, drawn with CSS only so nothing has to be downloaded. */
const pattern = (kind: string, accent: string, background: string): React.CSSProperties => {
    const tan = mix(background, '#C98B45', 0.65);
    switch (kind) {
        case 'leopard':
            return { backgroundColor: tan, backgroundImage: 'radial-gradient(ellipse 9px 6px at 12px 10px, #5a3414 55%, transparent 58%), radial-gradient(ellipse 7px 5px at 34px 30px, #7a4a1d 55%, transparent 58%), radial-gradient(ellipse 6px 8px at 8px 36px, #4a2a10 55%, transparent 58%)', backgroundSize: '44px 44px' };
        case 'dots':
            return { backgroundColor: mix(background, accent, 0.25), backgroundImage: `radial-gradient(${accent} 22%, transparent 24%)`, backgroundSize: '16px 16px' };
        case 'stripes':
            return { backgroundColor: mix(background, accent, 0.2), backgroundImage: `repeating-linear-gradient(45deg, ${accent} 0 6px, transparent 6px 16px)` };
        default:
            return { backgroundColor: background };
    }
};

/** Muse: a framed creator profile with a pattern border, round contact icons and your own numbers. */
export default function MuseRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const stats = statsToShow(design.options.stats, preview);
    const icons = contactIcons(card);
    const portrait = design.images.portrait || card.photo_url;
    const frame = String(design.options.border_pattern ?? 'leopard');

    return (
        <main className={`flex-1 w-full p-3.5 @3xl:p-7 flex ${fontJost.className}`} style={pattern(frame, accent, background)}>
            <div className="mx-auto w-full max-w-[430px] @3xl:max-w-[1200px] rounded-[26px] px-5 @3xl:px-10 py-7 @3xl:py-10 @3xl:grid @3xl:grid-cols-[0.9fr_1fr] @3xl:gap-14 @3xl:items-center" style={{ backgroundColor: background, color: text }}>
                <div className="flex justify-center">
                    <div className="w-[200px] h-[200px] @3xl:w-full @3xl:h-auto @3xl:aspect-[4/5] rounded-full @3xl:rounded-2xl overflow-hidden shrink-0" style={{ backgroundColor: mix(background, accent, 0.12) }}>
                        <Photo src={portrait} alt={name || 'Portrait'} className="w-full h-full" preview={preview} />
                    </div>
                </div>
                <div className="text-center mt-4 @3xl:mt-0">
                    <h1 className={`${fontPlayfair.className} italic font-medium text-[44px] @3xl:text-[88px] leading-[1.02] break-words`}>{name}</h1>
                    {role && <p className="uppercase tracking-[0.3em] text-[12px] @3xl:text-[19px] mt-3 font-medium break-words">{role}</p>}
                    {icons.length > 0 && <div className="flex justify-center gap-8 my-5 @3xl:my-7" style={{ color: accent }}>{icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label}>{i.icon}</a>)}</div>}
                    {stats.length > 0 && (
                        <div className="flex justify-center my-5 @3xl:my-7">
                            {stats.map((s, i) => (
                                <div key={i} className="px-4 text-center" style={i ? { borderLeft: `1px solid ${mix(background, text, 0.3)}` } : undefined}>
                                    <div className={`${fontPlayfair.className} text-[32px] @3xl:text-[52px]`}>{s.value}</div>
                                    <div className="text-[12px] @3xl:text-[17px] opacity-80 break-words">{s.label}</div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="flex gap-3">
                        <button type="button" onClick={actions.saveContact} className="flex-1 h-[54px] @3xl:h-16 rounded-full font-semibold text-[16px] @3xl:text-[20px] flex items-center justify-center gap-2 cursor-pointer" style={{ backgroundColor: accent, color: readableOn(accent) }}><UserPlus size={18} />Save Contact</button>
                        <button type="button" onClick={actions.share} aria-label="Share Card" className="w-[54px] h-[54px] @3xl:w-16 @3xl:h-16 rounded-full flex items-center justify-center cursor-pointer" style={{ border: `1.5px solid ${accent}`, color: accent }}><Share2 size={18} /></button>
                    </div>
                    <div className="space-y-2.5 mt-3 @3xl:space-y-0 @3xl:grid @3xl:grid-cols-2 @3xl:gap-3">
                        {linksToShow(design.links, preview, 2).map((l) => (
                            <LinkAnchor key={l.id} link={l} className="flex items-center justify-center min-h-12 @3xl:min-h-[58px] rounded-full font-medium text-[15px] @3xl:text-[19px] px-4 text-center break-words" style={{ border: `1.5px solid ${accent}` }}>
                                <span className="min-w-0 break-words">{l.label}</span>
                            </LinkAnchor>
                        ))}
                    </div>
                    <ProfileFooter className="mt-5" />
                </div>
            </div>
        </main>
    );
}
