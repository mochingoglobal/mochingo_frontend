'use client';

import { ArrowRight, Share2, UserPlus } from 'lucide-react';
import { fontAnton, fontCormorant, fontJost, fontLora, fontMontserrat, fontOswald, fontPlayfair, fontPoppins, fontScript, fontVibes } from '@/lib/cardFonts';
import { readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

/**
 * Olive: an editorial portrait that fades into the page, a serif name with script initials, and photo links for services.
 * Phone: name and portrait side by side, then buttons, links and icons. Desktop: portrait | name and buttons | links.
 */
export default function OliveRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const initials = String(design.options.initials ?? '').trim() || (preview ? 'ab' : '');
    const icons = contactIcons(card);
    const portrait = design.images.portrait || card.photo_url;
    const hasPortrait = Boolean(portrait) || Boolean(preview);
    const links = linksToShow(design.links, preview);
    const onAccent = readableOn(accent);

    const TEXT_FONT = { serif: fontCormorant, sans: fontJost, script: fontScript, display: fontPlayfair, lora: fontLora, montserrat: fontMontserrat, poppins: fontPoppins, oswald: fontOswald, anton: fontAnton, vibes: fontVibes } as const;
    const TEXT_WEIGHT = { regular: 'font-normal', bold: 'font-bold' } as const;
    const TEXT_SIZE = {
        small: 'text-[18px] @3xl:text-[clamp(18px,1.8cqw,26px)]',
        medium: 'text-[21px] @3xl:text-[clamp(20px,2.1cqw,32px)]',
        large: 'text-[25px] @3xl:text-[clamp(25px,2.6cqw,40px)]',
    } as const;
    const TEXT_V = { top: 'items-start pt-3.5 @3xl:pt-4', middle: 'items-center', bottom: 'items-end pb-3.5 @3xl:pb-4' } as const;
    const col2 = hasPortrait ? '@3xl:col-start-2' : '@3xl:col-start-1';
    const col3 = hasPortrait ? '@3xl:col-start-3' : '@3xl:col-start-2';

    return (
        <main className={`relative overflow-hidden flex flex-col flex-1 w-full ${fontJost.className}`} style={{ backgroundColor: background, color: text }}>
            {/* Phone: the portrait sits top right and melts into the page on its left and bottom. Desktop: it fills the left of the page, full height. */}
            {hasPortrait && (
                <div aria-hidden={!portrait} className="absolute top-0 right-0 w-[56%] h-[320px] max-w-[240px] min-[431px]:right-[calc(50%-215px)] @3xl:right-auto @3xl:left-0 @3xl:max-w-none @3xl:w-[40%] @3xl:h-full [mask-image:linear-gradient(to_left,#000_50%,transparent),linear-gradient(to_top,transparent,#000_24%)] [mask-composite:intersect] [-webkit-mask-composite:source-in] @3xl:[mask-image:linear-gradient(to_right,#000_60%,transparent)]">
                    <Photo src={portrait} alt={name || 'Portrait'} className="w-full h-full object-top" preview={preview} />
                </div>
            )}
            <div className={`relative mx-auto w-full max-w-[430px] @3xl:max-w-none px-5 @3xl:px-0 pt-7 pb-6 flex flex-col flex-1 @3xl:grid @3xl:grid-rows-[1fr_auto_1fr_auto] @3xl:min-h-[620px] ${hasPortrait ? '@3xl:grid-cols-[34fr_24fr_42fr]' : '@3xl:grid-cols-[1fr_1fr]'}`}>
                <div className={`relative z-10 pt-5 pr-[46%] min-h-[270px] @3xl:min-h-0 @3xl:pt-0 @3xl:pr-6 @3xl:self-end ${col2} @3xl:row-start-1`}>
                    {initials && (
                        <div className="flex items-end gap-3 -mb-1 opacity-45" aria-hidden>
                            <span className={`${fontScript.className} text-[54px] @3xl:text-[clamp(70px,7.6cqw,118px)] leading-none break-all`}>{initials}</span>
                            <svg viewBox="0 0 260 40" className="hidden @3xl:block w-[clamp(120px,14cqw,230px)] h-auto mb-3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"><path d="M2 30 C 50 4, 120 34, 258 8" /></svg>
                        </div>
                    )}
                    <h1 className={`${fontCormorant.className} text-[46px] @3xl:text-[clamp(60px,6.6cqw,108px)] leading-[0.94] font-medium break-words`}>{name}</h1>
                    {role && <p className="mt-3 @3xl:mt-5 tracking-[0.14em] text-[13px] @3xl:text-[clamp(15px,1.45cqw,22px)] break-words">{role}</p>}
                </div>

                <div className={`relative z-10 flex items-center gap-2.5 mt-1 @3xl:mt-7 @3xl:pr-6 ${col2} @3xl:row-start-2`}>
                    <button type="button" onClick={actions.saveContact} className="flex-1 h-[52px] @3xl:h-12 rounded-full font-medium text-[15.5px] flex items-center justify-center gap-2 cursor-pointer" style={{ backgroundColor: accent, color: onAccent }}><UserPlus size={18} />Save Contact</button>
                    <button type="button" onClick={actions.share} aria-label="Share Card" className="w-[52px] h-[52px] @3xl:w-12 @3xl:h-12 rounded-full flex items-center justify-center cursor-pointer" style={{ border: `1.5px solid ${accent}`, color: accent }}><Share2 size={18} /></button>
                </div>

                <div className={`relative z-10 mt-3.5 space-y-2.5 @3xl:mt-0 @3xl:space-y-3 @3xl:row-span-3 @3xl:row-start-1 @3xl:pr-5 ${col3} @3xl:self-center`}>
                    {links.map((l) => {
                        const photo = Boolean(l.image) || Boolean(preview);
                        const st = l.text_style;
                        // Left or centre puts the words over the photo; the default (right) keeps them in the olive panel beside it.
                        const overPhoto = photo && (st?.h === 'left' || st?.h === 'center');
                        const wide = overPhoto || !photo;
                        const font = TEXT_FONT[st?.font ?? 'serif'];
                        return (
                            <LinkAnchor key={l.id} link={l} className="relative flex items-stretch rounded-[14px] overflow-hidden h-[112px] @3xl:h-auto @3xl:aspect-[3.1/1]" style={{ backgroundColor: accent, color: onAccent }}>
                                {photo && (
                                    <div className="absolute inset-y-0 left-0 w-[66%] [mask-image:linear-gradient(to_right,#000_52%,transparent)]">
                                        <Photo src={l.image} alt="" className="w-full h-full" preview={preview} />
                                    </div>
                                )}
                                <div className={`${font.className} absolute inset-y-0 right-0 flex ${TEXT_V[st?.v ?? 'middle']} justify-between gap-2 pr-4 @3xl:pr-5 ${TEXT_SIZE[st?.size ?? 'medium']} leading-tight ${st?.weight ? TEXT_WEIGHT[st.weight] : 'font-medium'} ${wide ? 'left-0 pl-5' : 'w-[50%]'}`}
                                    style={{ color: st?.color ?? onAccent, textShadow: overPhoto ? '0 1px 10px rgba(0,0,0,.55)' : undefined }}>
                                    <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${st?.h === 'center' ? 'text-center' : 'text-left'}`}>{l.label}</span>
                                    <ArrowRight size={22} className="shrink-0 self-center" />
                                </div>
                            </LinkAnchor>
                        );
                    })}
                </div>

                {icons.length > 0 && (
                    <div className={`relative z-10 flex justify-center @3xl:justify-start gap-3.5 mt-5 @3xl:mt-6 ${col2} @3xl:row-start-3 @3xl:self-start`}>
                        {icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label} className="w-11 h-11 @3xl:w-10 @3xl:h-10 rounded-full flex items-center justify-center" style={{ border: `1.5px solid ${accent}`, color: accent }}>{i.icon}</a>)}
                    </div>
                )}
                <ProfileFooter className="relative z-10 mt-7 @3xl:col-span-full @3xl:row-start-4 @3xl:self-end" />
            </div>
        </main>
    );
}
