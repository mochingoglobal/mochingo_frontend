'use client';

import { RotateCcw } from 'lucide-react';
import { fontAnton, fontCormorant, fontJost, fontLora, fontMontserrat, fontOswald, fontPlayfair, fontPoppins, fontScript, fontVibes } from '@/lib/cardFonts';
import { mergeTextStyle, TEXT_COLOUR_PRESETS, TEXT_FONT_CHOICES, TEXT_SIZE_CHOICES, TEXT_WEIGHT_CHOICES } from '@/lib/linkTextStyle';
import { isHex } from '@/lib/colour';
import type { CardLink, LinkTextStyle } from '@/types/card-design.types';
import ColourField from './ColourField';
import Field from './Field';

const FONT_CLASS = { serif: fontCormorant.className, sans: fontJost.className, script: fontScript.className, display: fontPlayfair.className, lora: fontLora.className, montserrat: fontMontserrat.className, poppins: fontPoppins.className, oswald: fontOswald.className, anton: fontAnton.className, vibes: fontVibes.className } as const;
const H = ['left', 'center', 'right'] as const;
const V = ['top', 'middle', 'bottom'] as const;
const H_NAME = { left: 'left', center: 'centre', right: 'beside the photo' } as const;

/** Font, size, colour and place of one photo button's text. Nothing chosen = the template's own look. */
export default function ButtonTextStyle({ link, defaultColour, onChange }: { link: CardLink; defaultColour: string; onChange: (l: CardLink) => void }) {
    const st: LinkTextStyle = link.text_style ?? {};
    const set = (patch: Partial<Record<keyof LinkTextStyle, string | undefined>>) => onChange({ ...link, text_style: mergeTextStyle(link.text_style, patch) });
    const h = st.h ?? 'right';
    const v = st.v ?? 'middle';
    const chip = (on: boolean) => `h-10 px-3.5 rounded-full text-[13.5px] font-semibold border cursor-pointer ${on ? 'bg-[#5B2FD0] text-white border-[#5B2FD0]' : 'bg-white text-[#3A352F] border-[#DDD6CC]'}`;
    return (
        <details className="rounded-xl border border-[#E5E0F2] px-3.5 py-2.5" open={Boolean(link.text_style)}>
            <summary className="text-[13.5px] font-bold cursor-pointer">Button text style{link.text_style ? ' · customised' : ''}</summary>
            <div className="space-y-5 mt-4">
                <Field label="Font">
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Font">
                        {TEXT_FONT_CHOICES.map((f) => (
                            <button key={f.value} type="button" role="radio" aria-checked={(st.font ?? 'serif') === f.value} onClick={() => set({ font: f.value === 'serif' ? undefined : f.value })} className={`${chip((st.font ?? 'serif') === f.value)} ${FONT_CLASS[f.value]} !text-[16px]`}>{f.label}</button>
                        ))}
                    </div>
                </Field>
                <Field label="Weight">
                    <div className="flex gap-2" role="radiogroup" aria-label="Weight">
                        {TEXT_WEIGHT_CHOICES.map((w) => {
                            const on = (st.weight ?? 'medium') === w.value;
                            return <button key={w.value} type="button" role="radio" aria-checked={on} onClick={() => set({ weight: w.value === 'medium' ? undefined : w.value })} className={`${chip(on)} ${w.value === 'bold' ? '!font-extrabold' : w.value === 'regular' ? '!font-normal' : ''}`}>{w.label}</button>;
                        })}
                    </div>
                </Field>
                <Field label="Size">
                    <div className="flex gap-2" role="radiogroup" aria-label="Size">
                        {TEXT_SIZE_CHOICES.map((z) => (
                            <button key={z.value} type="button" role="radio" aria-checked={(st.size ?? 'medium') === z.value} onClick={() => set({ size: z.value === 'medium' ? undefined : z.value })} className={chip((st.size ?? 'medium') === z.value)}>{z.label}</button>
                        ))}
                    </div>
                </Field>
                <ColourField label="Text colour" value={st.color ?? defaultColour} presets={TEXT_COLOUR_PRESETS} isCustom={Boolean(st.color)}
                    onChange={(hex) => { if (isHex(hex)) set({ color: hex }); }} onReset={() => set({ color: undefined })} />
                <Field label="Where the text sits" hint={`Now: ${V.indexOf(v) === 1 ? 'middle' : v}, ${H_NAME[h]}. Left or centre puts the words over the photo.`}>
                    <div className="grid grid-cols-3 grid-rows-3 gap-1.5 rounded-xl p-2 bg-[#4A4A22]/90 max-w-[260px] aspect-[2.2/1]" role="radiogroup" aria-label="Text position">
                        {V.map((row) => H.map((col) => {
                            const on = row === v && col === h;
                            return (
                                <button key={`${row}-${col}`} type="button" role="radio" aria-checked={on} aria-label={`${row} ${H_NAME[col]}`} onClick={() => set({ h: col, v: row })} className="rounded-md flex items-center justify-center cursor-pointer min-h-7">
                                    <span className={`block rounded-full ${on ? 'w-4 h-4 bg-white ring-2 ring-[#C9BFF0]' : 'w-2 h-2 bg-white/45'}`} />
                                </button>
                            );
                        }))}
                    </div>
                </Field>
                {link.text_style && <button type="button" onClick={() => onChange({ ...link, text_style: undefined })} className="h-10 px-3 rounded-lg text-[13px] font-semibold text-[#6B6560] hover:text-[#111111] flex items-center gap-1.5 cursor-pointer"><RotateCcw size={13} />Back to the original look</button>}
            </div>
        </details>
    );
}
