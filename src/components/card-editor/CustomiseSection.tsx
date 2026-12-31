'use client';

import { Plus, X } from 'lucide-react';
import type { OptionField, StatRow } from '@/types/card-design.types';
import Field, { inputClass, Section } from './Field';
import ImageField from './ImageField';
import { PAGE_BUTTON_KEYS } from './PageButtonSettings';
import type { CardEditorState } from './useCardEditor';

/** One template-specific setting, drawn from its definition in the registry (so a new template needs no new editor code). */
export function OptionControl({ field, value, onChange }: { field: OptionField; value: unknown; onChange: (v: unknown) => void }) {
    const id = `opt-${field.key}`;
    switch (field.type) {
        case 'text':
            return (
                <Field label={field.label} htmlFor={id} hint={field.help}>
                    <input id={id} className={inputClass} value={String(value ?? '')} maxLength={field.max} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
                </Field>
            );
        case 'select': {
            const current = String(value ?? field.default);
            return (
                <Field label={field.label} hint={field.help}>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.label}>
                        {field.choices.map((c) => (
                            <button key={c.value} type="button" role="radio" aria-checked={current === c.value} onClick={() => onChange(c.value)} className={`h-10 px-4 rounded-full text-[13.5px] font-semibold border cursor-pointer ${current === c.value ? 'bg-[#5B2FD0] text-white border-[#5B2FD0]' : 'bg-white text-[#3A352F] border-[#DDD6CC]'}`}>{c.label}</button>
                        ))}
                    </div>
                </Field>
            );
        }
        case 'multiselect': {
            const current = Array.isArray(value) ? (value as string[]) : field.defaults;
            return (
                <Field label={field.label} hint={field.help}>
                    <div className="flex flex-wrap gap-2">
                        {field.choices.map((c) => {
                            const on = current.includes(c.value);
                            return (
                                <button key={c.value} type="button" role="checkbox" aria-checked={on} onClick={() => onChange(on ? current.filter((v) => v !== c.value) : [...current, c.value])} className={`h-10 px-4 rounded-full text-[13.5px] font-semibold border cursor-pointer ${on ? 'bg-[#EFE9FF] text-[#4B22B5] border-[#B9A8EC]' : 'bg-white text-[#6B6560] border-[#DDD6CC]'}`}>{c.label}</button>
                            );
                        })}
                    </div>
                </Field>
            );
        }
        case 'stats': {
            const rows = Array.isArray(value) ? (value as StatRow[]) : [];
            const set = (next: StatRow[]) => onChange(next);
            return (
                <Field label={field.label} hint={field.help}>
                    <div className="space-y-2">
                        {rows.map((r, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <input aria-label={`Number ${i + 1} value`} className={`${inputClass} w-28`} value={r.value} maxLength={field.valueMax} placeholder="48K" onChange={(e) => set(rows.map((x, n) => (n === i ? { ...x, value: e.target.value } : x)))} />
                                <input aria-label={`Number ${i + 1} label`} className={inputClass} value={r.label} maxLength={field.labelMax} placeholder="Followers" onChange={(e) => set(rows.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)))} />
                                <button type="button" aria-label={`Remove number ${i + 1}`} onClick={() => set(rows.filter((_, n) => n !== i))} className="w-10 h-10 shrink-0 rounded-lg text-[#6B6560] hover:text-red-600 flex items-center justify-center cursor-pointer"><X size={16} /></button>
                            </div>
                        ))}
                        {rows.length < field.maxItems && <button type="button" onClick={() => set([...rows, { value: '', label: '' }])} className="h-10 px-3 rounded-lg border border-dashed border-[#B9A8EC] text-[#4B22B5] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"><Plus size={15} />Add a number</button>}
                    </div>
                </Field>
            );
        }
    }
}

/** Photos and settings that only the selected template has. Hidden entirely for templates with none (Classic). */
export default function CustomiseSection({ ed, token, part = 'all' }: { ed: CardEditorState; token: string; part?: 'all' | 'photos' | 'settings' }) {
    const t = ed.selectedTemplate;
    if (!t || !ed.draft) return null;
    const s = ed.selectedSettings;
    // The portrait is edited under "Your details" (one photo, not two), so it is not repeated here.
    const slots = t.image_slots.filter((x) => x.key !== 'portrait');
    return (
        <div className="space-y-4">
            {part !== 'settings' && slots.length > 0 && (
                <Section title="Photos" description={`Tap a photo to change it. You will frame it to fit the ${t.name} design.`}>
                    {slots.map((slot) => (
                        <ImageField key={slot.key} label={slot.label} help={slot.help} aspect={slot.aspect} value={s.images[slot.key]} token={token} slot={slot.key} templateKey={t.key}
                            onChange={(url) => ed.update((d) => { if (url) d.settings[t.key].images[slot.key] = url; else delete d.settings[t.key].images[slot.key]; })} />
                    ))}
                </Section>
            )}
            {part !== 'photos' && t.option_fields.some((f) => f.type !== 'stats' && !PAGE_BUTTON_KEYS.includes(f.key)) && (
                <Section title={`${t.name} settings`}>
                    {t.option_fields.filter((f) => f.type !== 'stats' && !PAGE_BUTTON_KEYS.includes(f.key)).map((f) => (
                        <OptionControl key={f.key} field={f} value={s.options[f.key]} onChange={(v) => ed.update((d) => { if (v === '' || v === undefined) delete d.settings[t.key].options[f.key]; else d.settings[t.key].options[f.key] = v; })} />
                    ))}
                </Section>
            )}
        </div>
    );
}
