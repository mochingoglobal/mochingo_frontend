'use client';

import { RotateCcw } from 'lucide-react';
import { isHex, readableOn } from '@/lib/colour';
import { TEXT_FONT_CLASS } from '@/lib/textFonts';
import type { OptionField } from '@/types/card-design.types';
import ColourField from './ColourField';
import Field, { inputClass, Section } from './Field';
import type { CardEditorState } from './useCardEditor';

/** The option keys that belong to the page button. They are edited here, so the general settings list skips them. */
export const PAGE_BUTTON_KEYS = ['cta_label', 'cta_url', 'cta_show', 'cta_place', 'cta_shape', 'cta_color', 'cta_text_color', 'cta_font', 'cta_weight', 'cta_size'];
const STYLE_KEYS = ['cta_place', 'cta_shape', 'cta_color', 'cta_text_color', 'cta_font', 'cta_weight', 'cta_size'];

/** Everything about the one big enquiry button under the projects list (text, address, colours, font, size, shape, place). */
export default function PageButtonSettings({ ed }: { ed: CardEditorState }) {
    const t = ed.selectedTemplate;
    if (!t || !ed.draft || !t.showcase) return null;
    const options = ed.selectedSettings.options as Record<string, string | undefined>;
    const field = (key: string) => t.option_fields.find((f) => f.key === key) as OptionField | undefined;
    const set = (key: string, value?: string) => ed.update((d) => { const o = d.settings[t.key].options; if (value === undefined || value === '') delete o[key]; else o[key] = value; });
    const accent = ({ ...t.default_theme, ...ed.selectedSettings.theme }).accent ?? '#4A4A22';
    const bg = isHex(options.cta_color ?? '') ? options.cta_color! : accent;
    const hidden = options.cta_show === 'hide';
    const touched = STYLE_KEYS.some((k) => options[k] !== undefined);
    const chip = (on: boolean) => `h-10 px-3.5 rounded-full text-[13.5px] font-semibold border cursor-pointer ${on ? 'bg-[#5B2FD0] text-white border-[#5B2FD0]' : 'bg-white text-[#3A352F] border-[#DDD6CC]'}`;
    const choose = (key: string, label: string, fallback: string, extra?: (v: string) => string) => {
        const f = field(key);
        if (!f || f.type !== 'select') return null;
        const current = options[key] ?? fallback;
        return (
            <Field label={label}>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
                    {f.choices.map((c) => <button key={c.value} type="button" role="radio" aria-checked={current === c.value} onClick={() => set(key, c.value === fallback ? undefined : c.value)} className={`${chip(current === c.value)} ${extra?.(c.value) ?? ''}`}>{c.label}</button>)}
                </div>
            </Field>
        );
    };
    return (
        <Section title="Page button" description={`The big button on your ${t.showcase.label.toLowerCase()} page. Change its words, where it goes and how it looks.`}>
            {choose('cta_show', 'Show this button', 'show')}
            {!hidden && (
                <>
                    <Field label="Button text" htmlFor="pb-label"><input id="pb-label" className={inputClass} value={options.cta_label ?? ''} maxLength={40} placeholder={t.showcase.default_cta} onChange={(e) => set('cta_label', e.target.value)} /></Field>
                    <Field label="Opens" htmlFor="pb-url" hint="Leave empty to open WhatsApp on your phone number."><input id="pb-url" className={inputClass} inputMode="url" value={options.cta_url ?? ''} placeholder="https://wa.me/919876543210" onChange={(e) => set('cta_url', e.target.value)} /></Field>
                    {choose('cta_place', 'Where it sits', 'bottom')}
                    {choose('cta_shape', 'Shape', 'auto')}
                    {choose('cta_size', 'Size', 'medium')}
                    {choose('cta_font', 'Font', 'auto', (v) => `${TEXT_FONT_CLASS[v] ?? ''} !text-[16px]`)}
                    {choose('cta_weight', 'Text weight', 'bold', (v) => (v === 'bold' ? '!font-extrabold' : '!font-normal'))}
                    <ColourField label="Button colour" value={bg} presets={[accent, '#111111', '#FFFFFF', '#E8C77A']} isCustom={Boolean(options.cta_color)} onChange={(hex) => set('cta_color', hex)} onReset={() => set('cta_color')} />
                    <ColourField label="Button text colour" value={isHex(options.cta_text_color ?? '') ? options.cta_text_color! : readableOn(bg)} presets={['#FFFFFF', '#F4EFE4', '#111111']} isCustom={Boolean(options.cta_text_color)} onChange={(hex) => set('cta_text_color', hex)} onReset={() => set('cta_text_color')} />
                    {touched && <button type="button" onClick={() => STYLE_KEYS.forEach((k) => set(k))} className="text-[13px] font-semibold text-[#6B6560] hover:text-[#111111] flex items-center gap-1.5 cursor-pointer"><RotateCcw size={13} />Back to the original look</button>}
                </>
            )}
        </Section>
    );
}
