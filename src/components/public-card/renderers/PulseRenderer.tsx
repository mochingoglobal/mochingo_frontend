'use client';

import { Share2, UserPlus } from 'lucide-react';
import { fontAnton, fontPoppins } from '@/lib/cardFonts';
import { readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import LinkIcon from '../LinkIcon';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

const BARS: Record<string, number[]> = {
    pulse: [2, 3, 2, 4, 6, 10, 16, 24, 34, 24, 16, 10, 6, 10, 20, 30, 20, 10, 6, 4, 3, 2, 3, 2],
    dense: [6, 12, 8, 18, 10, 24, 14, 30, 12, 24, 8, 18, 12, 28, 10, 22, 8, 16, 6, 12, 8, 14, 6, 10],
    calm: [4, 5, 6, 7, 8, 9, 10, 11, 10, 9, 8, 7, 6, 7, 8, 9, 8, 7, 6, 5, 4, 4, 3, 3],
};

/** Pulse: a big oval portrait, a bold condensed name (it overlaps the portrait on desktop), a sound wave and outlined link pills. */
export default function PulseRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const bars = BARS[String(design.options.waveform ?? 'pulse')];
    const icons = contactIcons(card);
    const portrait = design.images.portrait || card.photo_url;
    const hasPortrait = Boolean(portrait) || Boolean(preview);
    const onAccent = readableOn(accent);
    const wave = bars && (
        <svg viewBox={`0 0 ${bars.length * 5} 40`} className="w-44 @3xl:w-72 h-9 @3xl:h-14" aria-hidden preserveAspectRatio="none">
            {bars.map((h, i) => <rect key={i} x={i * 5 + 1} y={20 - h / 2} width="2.4" height={h} rx="1.2" fill={accent} />)}
        </svg>
    );

    return (
        <main className={`flex-1 w-full ${fontPoppins.className}`} style={{ backgroundColor: background, color: text }}>
            <div className={`mx-auto w-full max-w-[430px] @3xl:max-w-[1240px] px-6 @3xl:px-10 pt-8 pb-6 min-h-full flex flex-col items-center @3xl:items-stretch @3xl:grid @3xl:gap-0 @3xl:content-center ${hasPortrait ? '@3xl:grid-cols-[1.15fr_1fr]' : '@3xl:grid-cols-1 @3xl:max-w-[760px]'}`}>
                {hasPortrait && (
                    <div className="w-[64%] @3xl:w-[92%] aspect-[4/5] @3xl:aspect-[4/5] overflow-hidden shrink-0 @3xl:row-span-2" style={{ borderRadius: '50%', backgroundColor: accent }}>
                        <Photo src={portrait} alt={name || 'Portrait'} className="w-full h-full object-top" preview={preview} />
                    </div>
                )}
                <div className={`flex flex-col items-center @3xl:items-start text-center @3xl:text-left w-full ${hasPortrait ? '@3xl:-ml-[18%] @3xl:justify-center @3xl:pr-4' : ''} relative z-10`}>
                    <div className="mt-3 @3xl:hidden">{wave}</div>
                    <h1 className={`${fontAnton.className} uppercase text-[58px] @3xl:text-[118px] leading-[0.92] break-words max-w-full mt-1 @3xl:mt-0`} style={{ color: accent }}>{name}</h1>
                    {role && <p className="text-[19px] @3xl:text-[28px] font-semibold mt-2 break-words max-w-full">{role}</p>}
                    {icons.length > 0 && (
                        <div className="flex gap-3 my-4 @3xl:order-last @3xl:mt-5 @3xl:mb-0">
                            {icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label} className="w-11 h-11 @3xl:w-14 @3xl:h-14 rounded-full bg-[#FBF3E6] text-[#111] flex items-center justify-center">{i.icon}</a>)}
                        </div>
                    )}
                </div>
                <div className={`flex flex-col items-center @3xl:items-start w-full gap-3 ${hasPortrait ? '@3xl:pl-10 @3xl:self-start @3xl:pt-4' : ''}`}>
                    <div className="hidden @3xl:block mb-3">{wave}</div>
                    <div className="flex gap-3 w-full max-w-[420px] @3xl:max-w-none">
                        <button type="button" onClick={actions.saveContact} className="flex-1 h-[54px] @3xl:h-[66px] rounded-full font-bold text-[16px] @3xl:text-[19px] flex items-center justify-center gap-2.5 cursor-pointer" style={{ backgroundColor: accent, color: onAccent }}><UserPlus size={20} />Save Contact</button>
                        <button type="button" onClick={actions.share} aria-label="Share Card" className="w-[54px] h-[54px] @3xl:w-[66px] @3xl:h-[66px] rounded-full flex items-center justify-center cursor-pointer" style={{ backgroundColor: accent, color: onAccent }}><Share2 size={20} /></button>
                    </div>
                    {linksToShow(design.links, preview, 2).map((l) => (
                        <LinkAnchor key={l.id} link={l} className="flex items-center justify-center @3xl:justify-start gap-3 w-full max-w-[420px] @3xl:max-w-none min-h-[54px] @3xl:min-h-[66px] px-5 rounded-full font-semibold text-[16px] @3xl:text-[19px]" style={{ border: `2px solid ${accent}` }}>
                            <LinkIcon name={l.icon} size={22} /><span className="min-w-0 break-words text-center @3xl:text-left">{l.label}</span>
                        </LinkAnchor>
                    ))}
                    <ProfileFooter className="mt-3 w-full" />
                </div>
            </div>
        </main>
    );
}
