'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { isHex, readableOn } from '@/lib/colour';
import { TEXT_FONT_CLASS } from '@/lib/textFonts';
import type { PublicShowcaseItem, ShowcaseCta } from '@/types/card-showcase.types';
import ProfileFooter from '../ProfileFooter';
import { Nav } from './Nav';
import type { ShowcaseDetailProps, ShowcaseListProps, ShowcaseViews } from './types';

/**
 * How one template dresses the shared showcase pages. Every template lists items the same way (back link, title,
 * a list that becomes a three-column grid on desktop, a detail page with a gallery) and differs in type, colour and shape.
 * Class names are written out in full where the styles are defined so Tailwind can see them.
 */
export interface ShowcaseStyle {
    /** Font of the whole page. */
    body: string;
    /** h1, and the item title on the detail page. */
    heading: string;
    /** Item title in the list (bold on phones, the heading style on desktop for the serif templates). */
    listTitle: string;
    /** Colour of headings and the back link: the accent on light pages, the text colour on dark ones. */
    ink: 'accent' | 'text';
    /** Corners of photos and thumbnails. */
    radius: string;
    /** Shape of the enquiry button. */
    button: string;
    /** Under the heading: the owner's name (default), their role and place, or their own numbers (Muse). */
    subtitle?: 'name' | 'role' | 'stats';
}

const statLine = (value: unknown) =>
    (Array.isArray(value) ? (value as { value?: string; label?: string }[]) : [])
        .filter((s) => s.value?.trim())
        .map((s) => `${s.value!.trim()} ${(s.label ?? '').trim().toLowerCase()}`.trim())
        .join('  \u00B7  ');

/** A photo, or a calm tinted block when the item has none. */
function Pic({ src, alt, className, tint }: { src?: string; alt: string; className?: string; tint: string }) {
    if (src) {
        // eslint-disable-next-line @next/next/no-img-element -- remote customer photo already resized by the CDN
        return <img src={src} alt={alt} className={`object-cover ${className ?? ''}`} loading="lazy" />;
    }
    return <div className={`flex items-center justify-center ${className ?? ''}`} style={{ backgroundColor: `${tint}22`, color: `${tint}99` }} role="img" aria-label={`${alt} (no photo yet)`}><ImageIcon size={28} /></div>;
}

const meta = (item: PublicShowcaseItem) => [item.category, item.price].filter(Boolean).join('  /  ');

/** The owner's shape choice for the page button, or the template's own when they have not chosen. */
const SHAPES: Record<string, string> = { pill: 'rounded-full', rounded: 'rounded-xl', square: 'rounded-none' };
const buttonShape = (options: Record<string, unknown>, original: string) => SHAPES[String(options.cta_shape)] ?? original;

const CTA_SIZE: Record<string, string> = { small: 'h-11 text-[14px]', medium: 'h-14 text-[16px]', large: 'h-16 text-[19px]' };

function CtaButton({ cta, accent, className = '', shape, options = {}, preview }: { cta: ShowcaseCta | null; accent: string; className?: string; shape: string; options?: Record<string, unknown>; preview?: boolean }) {
    if (!cta) return null;
    const external = /^https?:/i.test(cta.url);
    const bg = typeof options.cta_color === 'string' && isHex(options.cta_color) ? options.cta_color : accent;
    const fg = typeof options.cta_text_color === 'string' && isHex(options.cta_text_color) ? options.cta_text_color : readableOn(bg);
    const font = TEXT_FONT_CLASS[String(options.cta_font)] ?? '';
    return (
        <a href={cta.url} onClick={preview ? (e) => e.preventDefault() : undefined} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`flex items-center justify-center px-6 text-center ${CTA_SIZE[String(options.cta_size)] ?? CTA_SIZE.medium} ${options.cta_weight === 'regular' ? 'font-normal' : 'font-bold'} ${font} ${shape} ${className}`} style={{ backgroundColor: bg, color: fg }}>
            {cta.label}
        </a>
    );
}

function Frame({ style, header, back, backLabel, children }: { style: ShowcaseStyle; header: ShowcaseListProps['header']; back: ShowcaseListProps['back']; backLabel: string; children: React.ReactNode }) {
    const { accent, background, text } = header.design.theme;
    const ink = style.ink === 'accent' ? accent : text;
    return (
        <main className={`flex-1 w-full ${style.body}`} style={{ backgroundColor: background, color: text }}>
            <div className="mx-auto w-full max-w-[460px] @3xl:max-w-[1180px] px-5 @3xl:px-10 pt-5 pb-8 flex flex-col min-h-full">
                <div className="flex items-center justify-between gap-4 pb-3 border-b" style={{ borderColor: `${text}30` }}>
                    <Nav go={back} className="inline-flex items-center gap-1 font-bold text-[15px] py-1" style={{ color: ink }}><ChevronLeft size={16} />{backLabel}</Nav>
                    <span className="hidden @3xl:block font-bold text-[16px] truncate" style={{ color: ink }}>{header.card.name}</span>
                </div>
                {children}
                <ProfileFooter className="mt-auto pt-10" />
            </div>
        </main>
    );
}

function makeList(style: ShowcaseStyle) {
    return function List({ header, items, back, open, preview }: ShowcaseListProps) {
        const { accent, text } = header.design.theme;
        const ink = style.ink === 'accent' ? accent : text;
        const subtitle = style.subtitle === 'stats'
            ? statLine(header.design.options.stats)
            : style.subtitle === 'role'
                ? [header.card.role, header.card.location?.split(',')[0]].filter(Boolean).join('  /  ')
                : header.card.name;
        return (
            <Frame style={style} header={header} back={back} backLabel="Back to profile">
                <h1 className={`text-[38px] @3xl:text-[64px] leading-none mt-8 @3xl:mt-12 break-words ${style.heading}`} style={{ color: ink }}>{header.showcase.title}</h1>
                {subtitle && <p className="text-[15px] @3xl:text-[22px] mt-3 break-words">{subtitle}</p>}
                {header.design.options.cta_place === 'top' && <CtaButton cta={header.cta} accent={accent} shape={buttonShape(header.design.options, style.button)} options={header.design.options} preview={preview} className="mt-6 @3xl:w-[380px]" />}

                {items.length === 0 ? (
                    <p className="mt-10 text-[15px] opacity-80">{preview ? 'Nothing to show yet. Add your first item and it appears here.' : 'Nothing here yet.'}</p>
                ) : (
                    <ul className="mt-7 @3xl:mt-10 flex flex-col gap-5 @3xl:grid @3xl:grid-cols-3 @3xl:gap-7">
                        {items.map((item) => (
                            <li key={item.id}>
                                <Nav go={open(item)} className="group flex @3xl:flex-col items-center @3xl:items-stretch gap-4 w-full" label={`Open ${item.title}`}>
                                    <Pic src={item.images[0]} alt={item.title} tint={accent} className={`w-[118px] h-[118px] @3xl:w-full @3xl:h-auto @3xl:aspect-[4/3] shrink-0 ${style.radius}`} />
                                    <span className="flex-1 min-w-0 flex items-center justify-between gap-3 @3xl:items-start">
                                        <span className="min-w-0">
                                            <span className={`block text-[17px] @3xl:text-[28px] leading-snug break-words ${style.listTitle}`} style={{ color: style.ink === 'accent' ? accent : text }}>{item.title}</span>
                                            {meta(item) && <span className="block text-[13.5px] @3xl:text-[18px] mt-1 break-words">{meta(item)}</span>}
                                        </span>
                                        <ChevronRight size={20} className="shrink-0 @3xl:mt-2 transition-transform group-hover:translate-x-0.5" style={{ color: ink }} />
                                    </span>
                                </Nav>
                            </li>
                        ))}
                    </ul>
                )}
                {header.design.options.cta_place !== 'top' && <CtaButton cta={header.cta} accent={accent} shape={buttonShape(header.design.options, style.button)} options={header.design.options} preview={preview} className="mt-9 @3xl:w-[380px]" />}
            </Frame>
        );
    };
}

function makeDetail(style: ShowcaseStyle) {
    return function Detail({ header, items, item, back, open, preview }: ShowcaseDetailProps) {
        const { accent, text } = header.design.theme;
        const ink = style.ink === 'accent' ? accent : text;
        const [picked, setPicked] = useState(0);
        const index = items.findIndex((i) => i.id === item.id);
        const shown = item.images[Math.min(picked, Math.max(0, item.images.length - 1))];
        const two = (n: number) => String(n).padStart(2, '0');
        return (
            <Frame style={style} header={header} back={back} backLabel={`Back to ${header.showcase.label.toLowerCase()}`}>
                <div className="mt-6 @3xl:mt-10 flex flex-col @3xl:grid @3xl:grid-cols-[1.05fr_1fr] @3xl:gap-14">
                    <div>
                        <div className="relative">
                            <Pic src={shown} alt={item.title} tint={accent} className={`w-full aspect-[5/4] @3xl:aspect-[1/1] ${style.radius}`} />
                            {item.images.length > 1 && (
                                <>
                                    <button type="button" aria-label="Previous photo" onClick={() => setPicked((p) => (p - 1 + item.images.length) % item.images.length)} className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 text-[#111] flex items-center justify-center cursor-pointer"><ChevronLeft size={20} /></button>
                                    <button type="button" aria-label="Next photo" onClick={() => setPicked((p) => (p + 1) % item.images.length)} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 text-[#111] flex items-center justify-center cursor-pointer"><ChevronRight size={20} /></button>
                                    <span className="absolute bottom-2 right-3 text-[12px] font-bold rounded-full px-2.5 py-0.5 bg-white/85 text-[#111]">{picked + 1} / {item.images.length}</span>
                                </>
                            )}
                        </div>
                        {item.images.length > 1 && (
                            <div className="flex gap-2.5 mt-3 overflow-x-auto py-1" role="group" aria-label="Photos">
                                {item.images.map((src, n) => (
                                    <button key={src} type="button" aria-label={`Show photo ${n + 1}`} aria-pressed={n === picked} onClick={() => setPicked(n)} className={`shrink-0 w-16 h-16 overflow-hidden cursor-pointer ${style.radius}`} style={{ outline: n === picked ? `3px solid ${accent}` : 'none', outlineOffset: 1 }}>
                                        {/* eslint-disable-next-line @next/next/no-img-element -- remote customer photo */}
                                        <img src={src} alt="" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="flex flex-col mt-6 @3xl:mt-0 @3xl:pt-6 min-w-0">
                        {meta(item) && <p className="font-bold text-[14.5px] @3xl:text-[20px] break-words" style={{ color: ink }}>{meta(item)}</p>}
                        <h1 className={`text-[30px] @3xl:text-[54px] leading-tight mt-1.5 @3xl:mt-3 break-words ${style.heading}`} style={{ color: ink }}>{item.title}</h1>
                        {item.description ? <p className="text-[16px] @3xl:text-[22px] leading-relaxed mt-3 @3xl:mt-5 whitespace-pre-line break-words">{item.description}</p> : preview && <p className="mt-3 opacity-60">Add a description to tell visitors more.</p>}
                        <CtaButton cta={item.cta} accent={accent} options={header.design.options} shape={buttonShape(header.design.options, style.button)} preview={preview} className="mt-8 @3xl:mt-auto @3xl:max-w-[480px]" />
                    </div>
                </div>
                {items.length > 1 && (
                    <div className="mt-8 @3xl:mt-10 flex items-center justify-between gap-4">
                        <div className="flex gap-2.5 overflow-x-auto py-1" role="group" aria-label={`More from ${header.showcase.title}`}>
                            {items.map((other) => (
                                <Nav key={other.id} go={open(other)} label={other.title} className={`shrink-0 w-[68px] h-[68px] @3xl:w-[88px] @3xl:h-[88px] overflow-hidden ${style.radius}`} style={{ outline: other.id === item.id ? `3px solid ${accent}` : 'none', outlineOffset: 1 }}>
                                    <Pic src={other.images[0]} alt={other.title} tint={accent} className="w-full h-full" />
                                </Nav>
                            ))}
                        </div>
                        <span className="font-bold text-[16px] @3xl:text-[20px] shrink-0" style={{ color: ink }}>{two(index + 1)} / {two(items.length)}</span>
                    </div>
                )}
            </Frame>
        );
    };
}

/** Build a template's showcase pages from its style. */
export const createShowcase = (style: ShowcaseStyle): ShowcaseViews => ({ List: makeList(style), Detail: makeDetail(style) });
