'use client';

import { ArrowRight, Share2, UserPlus } from 'lucide-react';
import { fontJost, fontPlayfair } from '@/lib/cardFonts';
import { mix, readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import LinkIcon from '../LinkIcon';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

/** Nocturne: a dark, quiet card. A ringed monogram or logo, a serif name in spaced capitals, gold outlined links and three collection photos. */
export default function NocturneRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const location = shownText(card.location, preview, 'Your location');
    const monogram = String(design.options.monogram ?? '').trim() || (name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase());
    const logo = design.images.logo;
    const photos = ['collection_1', 'collection_2', 'collection_3'].map((k) => design.images[k]);
    const showPhotos = Boolean(preview) || photos.some(Boolean);
    const icons = contactIcons(card);
    const line = mix(background, accent, 0.55);
    const gold = `linear-gradient(135deg, ${mix(accent, '#FFFFFF', 0.35)}, ${accent})`;

    const photoStrip = showPhotos && (
        <div className="grid grid-cols-3 gap-1.5 @3xl:gap-2">
            {photos.map((src, i) => <div key={i} className="aspect-[2/3] overflow-hidden" style={{ backgroundColor: mix(background, accent, 0.12) }}><Photo src={src} alt={`Collection photo ${i + 1}`} className="w-full h-full" preview={preview} /></div>)}
        </div>
    );

    return (
        <main className={`flex-1 w-full ${fontJost.className}`} style={{ backgroundColor: background, color: text }}>
            <div className="mx-auto w-full max-w-[430px] @3xl:max-w-[1200px] px-5 @3xl:px-12 pt-9 pb-6 min-h-full flex flex-col @3xl:grid @3xl:grid-cols-[1fr_1.25fr] @3xl:gap-0 @3xl:items-center">
                <div className="flex flex-col items-center text-center @3xl:pr-12 @3xl:py-8 @3xl:border-r" style={{ borderColor: line }}>
                    <div className="w-[88px] h-[88px] @3xl:w-36 @3xl:h-36 rounded-full overflow-hidden flex items-center justify-center shrink-0" style={{ border: `1.5px solid ${accent}`, color: accent }}>
                        {logo ? <Photo src={logo} alt="Logo" className="w-full h-full" /> : monogram ? <span className={`${fontPlayfair.className} text-[34px] @3xl:text-[56px] tracking-tight`}>{monogram}</span> : preview ? <Photo src={undefined} alt="" preview className="w-full h-full bg-transparent" /> : null}
                    </div>
                    <h1 className={`${fontPlayfair.className} font-normal text-[34px] @3xl:text-[54px] leading-tight mt-5 break-words max-w-full`}>{name}</h1>
                    {role && <p className="uppercase tracking-[0.32em] text-[12px] @3xl:text-[19px] mt-3 break-words max-w-full">{role}</p>}
                    {location && <p className="text-[13px] @3xl:text-[18px] mt-4 flex items-center gap-1.5"><span style={{ color: accent }}><LinkIcon name="map" size={15} /></span>{location}</p>}
                    <div className="flex items-center gap-3 mt-6 w-full max-w-[420px]">
                        <button type="button" onClick={actions.saveContact} className="flex-1 h-[52px] rounded-full font-semibold uppercase tracking-[0.18em] text-[13px] @3xl:text-[15px] flex items-center justify-center gap-2.5 cursor-pointer" style={{ background: gold, color: readableOn(accent) }}><UserPlus size={18} />Save Contact</button>
                        <button type="button" onClick={actions.share} aria-label="Share Card" className="w-[52px] h-[52px] rounded-full flex items-center justify-center cursor-pointer" style={{ border: `1.5px solid ${accent}`, color: text }}><Share2 size={18} /></button>
                    </div>
                    {icons.length > 0 && (
                        <div className="hidden @3xl:flex items-center justify-center mt-8" style={{ color: text }}>
                            {icons.map((i, n) => <a key={i.key} href={i.href} aria-label={i.label} className="px-6 py-1" style={n ? { borderLeft: `1px solid ${line}` } : undefined}>{i.icon}</a>)}
                        </div>
                    )}
                </div>

                <div className="mt-6 @3xl:mt-0 @3xl:pl-12 @3xl:py-8 flex flex-col gap-5 @3xl:gap-6">
                    <div className="hidden @3xl:block">{photoStrip}</div>
                    <div className="space-y-2.5">
                        {linksToShow(design.links, preview).map((l) => (
                            <LinkAnchor key={l.id} link={l} className="flex items-center gap-3 h-[50px] @3xl:h-[62px] px-4 rounded-lg uppercase tracking-[0.2em] text-[12.5px] @3xl:text-[15px]" style={{ border: `1px solid ${accent}` }}>
                                <span style={{ color: accent }} className="shrink-0"><LinkIcon name={l.icon} size={20} /></span>
                                <span className="flex-1 text-center truncate">{l.label}</span>
                                <ArrowRight size={18} className="shrink-0" style={{ color: accent }} />
                            </LinkAnchor>
                        ))}
                    </div>
                    <div className="@3xl:hidden">{photoStrip}</div>
                    {icons.length > 0 && (
                        <div className="flex items-center justify-center @3xl:hidden" style={{ color: text }}>
                            {icons.map((i, n) => <a key={i.key} href={i.href} aria-label={i.label} className="px-6 py-1" style={n ? { borderLeft: `1px solid ${line}` } : undefined}>{i.icon}</a>)}
                        </div>
                    )}
                </div>
                <ProfileFooter className="mt-6 @3xl:col-span-full @3xl:mt-4" />
            </div>
        </main>
    );
}
