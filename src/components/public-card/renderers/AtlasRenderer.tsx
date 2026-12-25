'use client';

import { ArrowUpRight, Share2, UserPlus } from 'lucide-react';
import { fontJost, fontPlayfair } from '@/lib/cardFonts';
import { mix, readableOn } from '@/lib/colour';
import ProfileFooter from '../ProfileFooter';
import LinkIcon from '../LinkIcon';
import { contactIcons, LinkAnchor, linksToShow, Photo, shownText } from './shared';
import type { RendererProps } from './types';

/** The small warm detail on the featured tile and the full stop after the name. */
const SPARK = '#F96015';

/** Atlas: a portrait in a soft organic frame, a dark social pill, one featured tile, link tiles and a photo strip. */
export default function AtlasRenderer({ card, design, actions, preview }: RendererProps) {
    const { accent, background, text } = design.theme;
    const name = shownText(card.name, preview, 'Your name');
    const role = shownText(card.role, preview, 'Your role');
    const icons = contactIcons(card);
    const portrait = design.images.portrait || card.photo_url;
    const featured = design.images.featured;
    const featuredTitle = String(design.options.featured_title ?? '').trim() || (preview ? 'Featured work' : '');
    const featuredUrl = String(design.options.featured_url ?? '').trim();
    const gallery = ['gallery_1', 'gallery_2', 'gallery_3'].map((k) => design.images[k]);
    const showGallery = Boolean(preview) || gallery.some(Boolean);
    const showFeatured = Boolean(preview) || Boolean(featured) || Boolean(featuredTitle);
    const links = linksToShow(design.links, preview, 2);
    const onAccent = readableOn(accent);
    const tile = mix(background, text, 0.07);

    const featuredInner = (
        <>
            {featured ? <Photo src={featured} alt={featuredTitle || 'Featured'} className="absolute inset-0 w-full h-full" /> : <Photo src={undefined} alt="" className="absolute inset-0 w-full h-full" preview={preview} />}
            <span className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.72), rgba(0,0,0,0) 62%)' }} />
            <span className={`${fontPlayfair.className} absolute left-4 bottom-4 right-16 text-white text-[24px] @3xl:text-[40px] leading-[1.05] font-medium break-words`}>{featuredTitle}</span>
            {featuredUrl && <span className="absolute right-3.5 bottom-3.5 w-10 h-10 @3xl:w-14 @3xl:h-14 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: SPARK }}><ArrowUpRight size={22} /></span>}
        </>
    );
    const featuredClass = 'relative block overflow-hidden rounded-2xl min-h-[250px] @3xl:min-h-[420px] h-full';

    return (
        <main className={`flex-1 w-full ${fontJost.className}`} style={{ backgroundColor: background, color: text }}>
            <div className="mx-auto w-full max-w-[430px] @3xl:max-w-[1240px] px-4 @3xl:px-10 pt-6 pb-6 min-h-full flex flex-col @3xl:grid @3xl:grid-cols-[1fr_1.15fr] @3xl:gap-12 @3xl:items-center">
                <div className="flex flex-col">
                    <div className="relative mx-auto @3xl:mx-0 w-[78%] @3xl:w-[88%] max-w-[470px]">
                        <svg viewBox="0 0 200 200" className="absolute -inset-[8%] w-[116%] h-[116%] pointer-events-none" aria-hidden>
                            <ellipse cx="100" cy="100" rx="96" ry="84" fill="none" stroke={SPARK} strokeWidth="0.8" transform="rotate(-24 100 100)" opacity="0.8" />
                            <circle cx="20" cy="132" r="4.5" fill={SPARK} /><circle cx="176" cy="38" r="5" fill={SPARK} /><circle cx="58" cy="176" r="3.5" fill={SPARK} />
                        </svg>
                        <div className="relative aspect-square overflow-hidden" style={{ borderRadius: '38% 62% 55% 45% / 46% 42% 58% 54%', border: `4px solid ${mix(accent, '#FFFFFF', 0.45)}`, boxShadow: `0 10px 30px ${accent}33`, backgroundColor: mix(background, accent, 0.12) }}>
                            <Photo src={portrait} alt={name || 'Portrait'} className="w-full h-full" preview={preview} />
                        </div>
                        {icons.length > 0 && (
                            <div className="absolute -right-3 @3xl:-right-10 top-[14%] flex flex-col items-center gap-4 py-4 px-2.5 rounded-full" style={{ backgroundColor: accent, color: onAccent }}>
                                {icons.map((i) => <a key={i.key} href={i.href} aria-label={i.label}>{i.icon}</a>)}
                            </div>
                        )}
                    </div>
                    <h1 className={`${fontPlayfair.className} font-bold text-[40px] @3xl:text-[68px] leading-[1.02] mt-4 @3xl:mt-8 break-words`}>{name}{name && <span style={{ color: SPARK }}>.</span>}</h1>
                    {role && <p className="text-[17px] @3xl:text-[26px] mt-1 break-words" style={{ color: mix(text, background, 0.25) }}>{role}</p>}
                    <div className="flex items-center gap-3 mt-4 @3xl:mt-7 max-w-[430px]">
                        <button type="button" onClick={actions.saveContact} className="flex-1 h-[52px] @3xl:h-14 rounded-full font-medium text-[16px] flex items-center justify-center gap-2 cursor-pointer" style={{ backgroundColor: accent, color: onAccent }}><UserPlus size={19} />Save Contact</button>
                        <button type="button" onClick={actions.share} aria-label="Share Card" className="w-[52px] h-[52px] @3xl:w-14 @3xl:h-14 rounded-full bg-white flex items-center justify-center cursor-pointer shadow-sm" style={{ color: text }}><Share2 size={19} /></button>
                    </div>
                </div>

                <div className="mt-5 @3xl:mt-0 flex flex-col gap-3">
                    <div className={`grid gap-3 ${showFeatured ? 'grid-cols-[1.05fr_1fr]' : 'grid-cols-1'}`}>
                        {showFeatured && (featuredUrl && !preview
                            ? <a href={featuredUrl} target="_blank" rel="noopener noreferrer" className={featuredClass} style={{ backgroundColor: accent }}>{featuredInner}</a>
                            : <div className={featuredClass} style={{ backgroundColor: accent }}>{featuredInner}</div>)}
                        <div className="flex flex-col gap-3 justify-start">
                            {links.map((l) => (
                                <LinkAnchor key={l.id} link={l} className="flex items-center gap-3 min-h-[52px] @3xl:min-h-[84px] px-3.5 @3xl:px-6 rounded-xl font-medium text-[14.5px] @3xl:text-[21px] shadow-[0_2px_6px_rgba(0,0,0,0.08)]" style={{ backgroundColor: tile }}>
                                    <LinkIcon name={l.icon} size={22} /><span className="flex-1 min-w-0 break-words">{l.label}</span>
                                </LinkAnchor>
                            ))}
                        </div>
                    </div>
                    {showGallery && (
                        <div className="grid grid-cols-3 gap-3">
                            {gallery.map((src, i) => <div key={i} className="aspect-[1/1] @3xl:aspect-[5/4] rounded-xl overflow-hidden" style={{ backgroundColor: tile }}><Photo src={src} alt={`Gallery photo ${i + 1}`} className="w-full h-full" preview={preview} /></div>)}
                        </div>
                    )}
                </div>
                <ProfileFooter className="mt-6 @3xl:col-span-full @3xl:mt-2" />
            </div>
        </main>
    );
}
