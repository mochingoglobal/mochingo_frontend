'use client';

import { ArrowUpRight, Share2, UserPlus } from 'lucide-react';
import { fontDyna, fontInter, fontMontserrat } from '@/lib/cardFonts';
import { readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

const TILE_COLOURS = ['#C9B6FF', '#CDF34F', '#FF9CB4'];

/** A paper tear as a clip-path: slow waves plus small ragged teeth, the same every time (no random on the page). */
const tear = (axis: 'bottom' | 'right', amp: number, base: number, seed: number, slope = 0) => {
    const n = 64;
    let r = seed;
    const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    const pts = Array.from({ length: n + 1 }, (_, i) => {
        const wave = Math.sin(i * 0.31 + seed) * 0.55 + Math.sin(i * 0.83 + seed * 2) * 0.25;
        const tooth = (rand() - 0.5) * (i % 3 === 0 ? 1.1 : 0.5);
        return { t: (i / n) * 100, d: base + slope * (i / n - 0.5) + amp * (wave * 0.6 + tooth) };
    });
    if (axis === 'bottom') return `polygon(0 0,100% 0,${[...pts].reverse().map((p) => `${p.t.toFixed(2)}% ${p.d.toFixed(2)}%`).join(',')})`;
    return `polygon(0 0,${pts.map((p) => `${p.d.toFixed(2)}% ${p.t.toFixed(2)}%`).join(',')},0 100%)`;
};
/** A strip of torn paper: all four edges are ragged by a few pixels, the same every time. */
const ragged = (seed: number) => {
    let r = seed;
    const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    const j = (max: number) => (rand() * max).toFixed(1);
    const top = Array.from({ length: 22 }, (_, i) => `${((i / 21) * 100).toFixed(1)}% ${j(i % 2 ? 5 : 3)}px`);
    const right = Array.from({ length: 4 }, (_, i) => `calc(100% - ${j(4)}px) ${(20 + i * 22).toFixed(0)}%`);
    const bottom = Array.from({ length: 22 }, (_, i) => `${(100 - (i / 21) * 100).toFixed(1)}% calc(100% - ${j(i % 2 ? 5 : 3)}px)`);
    const left = Array.from({ length: 4 }, (_, i) => `${j(4)}px ${(80 - i * 22).toFixed(0)}%`);
    return `polygon(${[...top, ...right, ...bottom, ...left].join(',')})`;
};
const CHIP_CLIP = ragged(23);
const TORN_Y = tear('bottom', 3, 95, 7, 4.5);
const TORN_X = tear('right', 5.5, 95.2, 11, -3.4);

/** Fine paper grain, drawn once as an inline image. `dark` = light flecks on the dark page, `light` = soft shadows on the cream page. */
const grain = (flecks: 'dark' | 'light') =>
    `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='${flecks === 'dark' ? '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.25' : '1 0 0 0 1  1 0 0 0 1  1 0 0 0 1  0 0 0 .9 -.3'}'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

const Daisy = ({ accent }: { accent: string }) => (
    <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx="40" cy="15" rx="9.5" ry="14" fill="#fff" stroke="#1E1E1E" strokeWidth="2" transform={`rotate(${i * 40} 40 40)`} />)}
        <circle cx="40" cy="40" r="14" fill={accent} stroke="#1E1E1E" strokeWidth="2" />
        <circle cx="35.5" cy="37" r="1.9" fill="#1E1E1E" /><circle cx="44.5" cy="37" r="1.9" fill="#1E1E1E" />
        <path d="M34 43q6 6 12 0" stroke="#1E1E1E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
);

/** Hand-lettered bounce: every letter leans and sits a little differently, the same way every time, like the name was drawn rather than typed. */
const LEAN = [-4, 3, -2, 4, -3, 2, -3, 3];
const LIFT = [0, -2, 1, -1, 2, -2, 1, 0];
function Lettering({ text }: { text: string }) {
    let n = 0;
    return (
        <>
            {text.split(' ').map((word, w) => (
                <span key={w} className="inline-block whitespace-nowrap mr-[.22em] last:mr-0">
                    {[...word].map((ch, i) => { const k = n++; return <span key={i} className="inline-block" style={{ transform: `translateY(${LIFT[k % 8] * 0.025}em) rotate(${LEAN[k % 8]}deg)` }}>{ch}</span>; })}
                </span>
            ))}
        </>
    );
}

/** Paper: a scrapbook. A chunky name, a taped photo print with stickers, then a torn edge onto a dark page of artwork and links. */
export default function PaperRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const stickers = Array.isArray(design.options.stickers) ? (design.options.stickers as string[]) : ['daisy', 'tape', 'underline'];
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
        <div className="flex items-center gap-3 @3xl:gap-5">
            <button type="button" onClick={actions.saveContact} className={`flex-1 @3xl:flex-none @3xl:w-[min(330px,60%)] h-14 @3xl:h-[clamp(56px,calc(var(--u)*5.4),76px)] rounded-full font-semibold text-[17px] @3xl:text-[clamp(17px,calc(var(--u)*1.7),24px)] flex items-center justify-center gap-2.5 cursor-pointer ${fontInter.className}`} style={{ backgroundColor: accent, color: onAccent }}><UserPlus size={22} strokeWidth={1.8} />Save Contact</button>
            <button type="button" onClick={actions.share} aria-label="Share Card" className="w-14 h-14 @3xl:w-[clamp(56px,calc(var(--u)*5.4),76px)] @3xl:h-[clamp(56px,calc(var(--u)*5.4),76px)] shrink-0 rounded-full flex items-center justify-center cursor-pointer" style={{ border: `1.5px solid ${c}`, color: c }}><Share2 size={22} strokeWidth={1.8} /></button>
        </div>
    );

    return (
        <main className={`flex-1 w-full flex flex-col @3xl:flex-row relative ${fontInter.className}`} style={{ backgroundColor: dark, '--torn-y': TORN_Y, '--torn-x': TORN_X, '--u': 'min(1cqw, 1.55svh)' } as React.CSSProperties}>
            <div className="absolute inset-0 opacity-[.35] pointer-events-none mix-blend-screen" style={{ backgroundImage: grain('light') }} aria-hidden />
            {/* The cream sheet */}
            <section className="relative z-[1] @3xl:flex-[0_0_44%] pb-16 min-h-[82cqw] @3xl:pb-0 [clip-path:var(--torn-y)] @3xl:[clip-path:var(--torn-x)] @3xl:min-h-[calc(var(--u)*58.8)]" style={{ backgroundColor: background, color: text }}>
                <div className="absolute inset-0 opacity-[.22] pointer-events-none mix-blend-multiply" style={{ backgroundImage: grain('dark') }} aria-hidden />
                <div className="@3xl:max-w-[calc(var(--u)*44)] @3xl:mx-auto @3xl:w-full @3xl:h-full flex flex-col">
                <div className="relative px-6 @3xl:pl-[7%] @3xl:pr-[7%] pt-6 @3xl:pt-[11%] @3xl:pb-[5%] min-h-full flex-1 flex flex-col">
                    <div className={`relative z-20 ${hasPortrait ? 'w-[56%]' : ''} @3xl:w-[80%] @3xl:ml-[12%]`}>
                        <h1 aria-label={name} className={`${fontDyna.className} leading-[.95] @3xl:leading-[.8] tracking-[-0.02em] [-webkit-text-stroke:.012em_currentColor] [stroke-linejoin:round] break-words text-[clamp(36px,19cqw,88px)] @3xl:text-[clamp(52px,calc(var(--u)*11),170px)]`}><Lettering text={name} /></h1>
                        {has('underline') && name && <svg viewBox="0 0 160 12" className="w-[62%] @3xl:w-[52%] mt-0.5 @3xl:mt-1 ml-[8%] @3xl:ml-[12%] -rotate-2" aria-hidden preserveAspectRatio="none"><path d="M3 8C30 1 60 11 92 5s48-2 64-3" stroke={accent} strokeWidth="5.5" fill="none" strokeLinecap="round" /></svg>}
                        {role && (
                            <span className={`${fontMontserrat.className} inline-block -rotate-[4deg] mt-2 @3xl:mt-1 @3xl:-ml-[10%] px-3.5 @3xl:px-4 py-1 @3xl:py-1.5 font-extrabold tracking-[-0.01em] text-[clamp(17px,6cqw,30px)] @3xl:text-[clamp(18px,calc(var(--u)*2.5),40px)] leading-[1.15] break-words max-w-full relative z-20`} style={{ backgroundColor: accent, color: onAccent, clipPath: CHIP_CLIP }}>
                                <span className="absolute inset-0 opacity-[.18] mix-blend-multiply pointer-events-none" style={{ backgroundImage: grain('dark') }} aria-hidden />
                                <span className="relative">{role}</span>
                            </span>
                        )}
                    </div>
                    {hasPortrait && (
                        <div className="absolute right-[2%] top-[5%] w-[46%] rotate-[3deg] @3xl:static @3xl:w-[54%] @3xl:mt-[2%] @3xl:ml-[28%] @3xl:-rotate-[3deg] @3xl:mb-3 z-10">
                            <div className="bg-[#FBFAF6] p-1.5 pb-5 @3xl:p-2.5 @3xl:pb-9 shadow-[0_8px_22px_rgba(0,0,0,.2)] relative">
                                {has('tape') && <span className="absolute -top-3 @3xl:-top-5 left-[62%] -translate-x-1/2 -rotate-3 w-[44%] h-6 @3xl:h-9 bg-[#E3D9AE]/90 shadow-sm z-10" />}
                                <div className="aspect-[5/6] @3xl:aspect-[1/.95] bg-black/5"><Photo src={portrait} alt={name || 'Portrait'} className="w-full h-full" preview={preview} /></div>
                            </div>
                            {has('daisy') && (
                                <span className="absolute -bottom-5 -right-1 w-[40%] @3xl:-bottom-8 @3xl:right-[-3%] @3xl:w-[28%] aspect-square block">
                                    <Daisy accent={accent} />
                                </span>
                            )}
                        </div>
                    )}
                    <div className="hidden @3xl:block mt-auto pt-4 pb-1 relative z-20">{saveShare(text)}</div>
                </div>
                </div>
            </section>
            {/* The dark page */}
            <section className="relative z-[1] px-6 @3xl:pl-[2%] @3xl:pr-[2%] pb-7 @3xl:pb-[calc(var(--u)*2.6)] pt-1 @3xl:pt-[calc(var(--u)*8.5)] @3xl:flex-1 flex flex-col" style={{ color: onDark }}>
                <div className="w-full max-w-[430px] mx-auto @3xl:max-w-[calc(var(--u)*53)] @3xl:mx-auto flex flex-col gap-4 @3xl:gap-[clamp(28px,calc(var(--u)*4.2),64px)] flex-1">
                    <div className="@3xl:hidden">{saveShare(onDark)}</div>
                    {showArt && (
                        <div className="grid grid-cols-3 gap-2.5 @3xl:gap-[2.4%]">
                            {art.map((src, i) => (
                                <div key={i} className="aspect-square overflow-hidden rounded-[3px] shadow-[0_3px_10px_rgba(0,0,0,.35)]" style={{ backgroundColor: TILE_COLOURS[i] }}>
                                    <Photo src={src} alt={`Artwork ${i + 1}`} className="w-full h-full" preview={preview} />
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="space-y-2.5 @3xl:space-y-[clamp(16px,calc(var(--u)*2),30px)]">
                        {linksToShow(design.links, preview, 2).map((l) => (
                            <LinkAnchor key={l.id} link={l} className="flex items-center gap-3 min-h-[46px] @3xl:min-h-[clamp(56px,calc(var(--u)*5.2),76px)] px-4 @3xl:px-[4%] rounded-md font-normal text-[17px] @3xl:text-[clamp(18px,calc(var(--u)*2.3),32px)]" style={{ border: `1.6px solid ${onDark}` }}>
                                <span className="flex-1 min-w-0 break-words">{l.label}</span><ArrowUpRight size={22} strokeWidth={1.5} className="shrink-0" />
                            </LinkAnchor>
                        ))}
                    </div>
                    {icons.length > 0 && <div className="flex justify-center gap-8 @3xl:gap-12 mt-0.5 @3xl:mt-2 @3xl:[&_svg]:w-8 @3xl:[&_svg]:h-8">{icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label}>{i.icon}</a>)}</div>}
                    <ProfileFooter className="mt-1 @3xl:mt-auto @3xl:text-[14px]" />
                </div>
            </section>
        </main>
    );
}
