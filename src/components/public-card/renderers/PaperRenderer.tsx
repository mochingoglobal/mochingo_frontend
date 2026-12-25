'use client';

import { ArrowUpRight, Share2, UserPlus } from 'lucide-react';
import { fontBowlby, fontPoppins } from '@/lib/cardFonts';
import { readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import LinkIcon from '../LinkIcon';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

const TILE_COLOURS = ['#C9B6FF', '#CDF34F', '#FF9CB4'];

/** A torn-paper edge as a clip-path: along the bottom on phones, down the right side on desktop. */
const tornEdge = (axis: 'bottom' | 'right') => {
    const n = 22;
    const pts = Array.from({ length: n + 1 }, (_, i) => ({ t: (i / n) * 100, d: 94 + (i % 2 ? 1.6 : -0.8) + ((i * 37) % 5) * 0.5 }));
    if (axis === 'bottom') return `polygon(0 0,100% 0,${[...pts].reverse().map((p) => `${p.t}% ${p.d}%`).join(',')})`;
    return `polygon(0 0,${pts.map((p) => `${p.d}% ${p.t}%`).join(',')},0 100%)`;
};
const TORN_Y = tornEdge('bottom');
const TORN_X = tornEdge('right');

const Daisy = ({ accent }: { accent: string }) => (
    <svg viewBox="0 0 60 60" className="w-full h-full" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="30" cy="12" rx="7" ry="11" fill="#fff" stroke="#222" strokeWidth="1.5" transform={`rotate(${i * 45} 30 30)`} />)}
        <circle cx="30" cy="30" r="9" fill={accent} stroke="#222" strokeWidth="1.5" />
        <circle cx="27" cy="28" r="1.2" fill="#222" /><circle cx="33" cy="28" r="1.2" fill="#222" />
        <path d="M26 32q4 4 8 0" stroke="#222" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
);

/** Paper: a scrapbook. A chunky name, a taped photo print with stickers, then a torn edge onto a dark page of artwork and links. */
export default function PaperRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const stickers = Array.isArray(design.options.stickers) ? (design.options.stickers as string[]) : ['daisy', 'sparkle', 'tape', 'underline'];
    const has = (s: string) => stickers.includes(s);
    const icons = contactIcons(card);
    const art = ['artwork_1', 'artwork_2', 'artwork_3'].map((k) => design.images[k]);
    const showArt = Boolean(preview) || art.some(Boolean);
    const portrait = design.images.portrait || card.photo_url;
    const hasPortrait = Boolean(portrait) || Boolean(preview);
    const dark = text;
    const onDark = background;
    const onAccent = readableOn(accent);

    const saveShare = (c: string) => (
        <div className="flex items-center gap-3">
            <button type="button" onClick={actions.saveContact} className="flex-1 h-14 @3xl:min-w-[290px] rounded-full font-bold text-[17px] flex items-center justify-center gap-2 cursor-pointer" style={{ backgroundColor: accent, color: onAccent }}><UserPlus size={20} />Save Contact</button>
            <button type="button" onClick={actions.share} aria-label="Share Card" className="w-14 h-14 rounded-full flex items-center justify-center cursor-pointer" style={{ border: `1.5px solid ${c}`, color: c }}><Share2 size={20} /></button>
        </div>
    );

    return (
        <main className={`flex-1 w-full flex flex-col @3xl:flex-row ${fontPoppins.className}`} style={{ backgroundColor: dark, '--torn-y': TORN_Y, '--torn-x': TORN_X } as React.CSSProperties}>
            <section className="relative px-6 @3xl:px-10 pt-8 pb-20 @3xl:pb-8 @3xl:pr-16 @3xl:flex-[1.05] [clip-path:var(--torn-y)] @3xl:[clip-path:var(--torn-x)]" style={{ backgroundColor: background, color: text }}>
                <div className="max-w-[430px] mx-auto @3xl:max-w-[560px] @3xl:mr-0 @3xl:ml-auto min-h-full flex flex-col">
                    <div className={`relative z-10 ${hasPortrait ? 'pr-[42%] @3xl:pr-0' : ''}`}>
                        {has('sparkle') && <svg viewBox="0 0 40 30" className="w-9 h-7 -mb-1" aria-hidden><path d="M6 24 12 16M16 12 20 3M27 15l9-3" stroke={accent === background ? text : accent} strokeWidth="3.5" strokeLinecap="round" /></svg>}
                        <h1 className={`${fontBowlby.className} text-[33px] @3xl:text-[96px] leading-[1.05] break-words`}>{name}</h1>
                        {has('underline') && name && <svg viewBox="0 0 120 8" className="w-28 @3xl:w-44 mt-1" aria-hidden><path d="M2 5c20-6 40 3 60-1s40 2 56-2" stroke={accent} strokeWidth="4.5" fill="none" strokeLinecap="round" /></svg>}
                        {role && <span className="inline-block -rotate-3 mt-3 px-3 py-1 font-bold text-[19px] @3xl:text-[32px] break-words max-w-full" style={{ backgroundColor: accent, color: onAccent }}>{role}</span>}
                    </div>
                    {hasPortrait && (
                        <div className="absolute right-6 top-8 w-[40%] @3xl:static @3xl:w-[300px] @3xl:mt-8 rotate-3 @3xl:self-start @3xl:ml-4">
                            <div className="bg-white p-1.5 pb-6 shadow-lg relative">
                                {has('tape') && <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-[#E8DDB5]/90 rotate-2" />}
                                <div className="aspect-square bg-black/5"><Photo src={portrait} alt={name || 'Portrait'} className="w-full h-full" preview={preview} /></div>
                            </div>
                            {has('daisy') && <span className="absolute -bottom-6 -right-4 w-16 h-16 @3xl:w-24 @3xl:h-24 block"><Daisy accent={accent} /></span>}
                        </div>
                    )}
                    <div className="hidden @3xl:block mt-auto pt-8">{saveShare(text)}</div>
                </div>
            </section>
            <section className="px-6 @3xl:px-12 pb-8 pt-1 @3xl:pt-12 @3xl:flex-1 flex flex-col @3xl:justify-center" style={{ color: onDark }}>
                <div className="w-full max-w-[430px] mx-auto @3xl:max-w-[560px] @3xl:mx-0 flex flex-col gap-4">
                    <div className="@3xl:hidden">{saveShare(onDark)}</div>
                    {showArt && (
                        <div className="grid grid-cols-3 gap-2.5 @3xl:gap-4">
                            {art.map((src, i) => (
                                <div key={i} className="aspect-[4/5] @3xl:aspect-square overflow-hidden rounded-sm" style={{ backgroundColor: TILE_COLOURS[i] }}>
                                    <Photo src={src} alt={`Artwork ${i + 1}`} className="w-full h-full" preview={preview} />
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="space-y-2.5 @3xl:space-y-4">
                        {linksToShow(design.links, preview, 2).map((l) => (
                            <LinkAnchor key={l.id} link={l} className="flex items-center gap-3 min-h-[50px] @3xl:min-h-[62px] px-4 rounded-md font-medium text-[16px] @3xl:text-[22px]" style={{ border: `1.5px solid ${onDark}` }}>
                                <LinkIcon name={l.icon} size={20} /><span className="flex-1 min-w-0 break-words">{l.label}</span><ArrowUpRight size={20} className="shrink-0" />
                            </LinkAnchor>
                        ))}
                    </div>
                    {icons.length > 0 && <div className="flex justify-center gap-8 mt-1 @3xl:mt-4">{icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label}>{i.icon}</a>)}</div>}
                    <ProfileFooter className="mt-2" />
                </div>
            </section>
        </main>
    );
}
