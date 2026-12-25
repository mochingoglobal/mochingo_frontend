'use client';

import Field, { inputClass, Section } from './Field';
import ImageField from './ImageField';
import type { CardEditorState } from './useCardEditor';
import type { ProfileData } from '@/types/card-design.types';

type TextKey = Exclude<keyof ProfileData, 'photo_url'>;

const text = (ed: CardEditorState, key: TextKey, label: string, max: number, props: { placeholder?: string; type?: string; hint?: string; inputMode?: 'tel' | 'email' | 'url' | 'text' } = {}) => {
    const value = ed.draft!.profile[key];
    return (
        <Field label={label} htmlFor={`pf-${key}`} hint={props.hint} error={value.length > max ? `At most ${max} characters.` : null}>
            <input id={`pf-${key}`} className={inputClass} value={value} maxLength={max + 20} placeholder={props.placeholder} type={props.type ?? 'text'} inputMode={props.inputMode} autoComplete="off" onChange={(e) => ed.update((d) => { d.profile[key] = e.target.value; })} />
        </Field>
    );
};

/** The details shared by every template: they stay the same when the template changes. */
export function ProfileSection({ ed, token }: { ed: CardEditorState; token: string }) {
    if (!ed.draft) return null;
    const t = ed.selectedTemplate;
    const portraitSlot = ed.canEdit ? t?.image_slots.find((s) => s.key === 'portrait') : undefined;
    return (
        <Section title="Profile" description="Shown on every template.">
            {portraitSlot && t ? (
                // One photo only: this template draws its portrait from here, framed in the shape it needs.
                <ImageField label="Your photo" help={`${portraitSlot.help ?? 'A clear photo of you.'} It is framed to fit the ${t.name} design.`} aspect={portraitSlot.aspect} value={ed.selectedSettings.images.portrait || ed.draft.profile.photo_url} token={token} slot="portrait" templateKey={t.key}
                    onChange={(url) => ed.update((d) => { if (url) d.settings[t.key].images.portrait = url; else { delete d.settings[t.key].images.portrait; d.profile.photo_url = null; } })} />
            ) : (
                <ImageField label="Profile photo" help="A clear photo of you or your logo. JPG, PNG or WebP." aspect="1:1" value={ed.draft.profile.photo_url} token={token} slot="profile_photo" templateKey="classic" round onChange={(url) => ed.update((d) => { d.profile.photo_url = url; })} />
            )}
            {text(ed, 'name', 'Name', 120, { placeholder: 'Your name' })}
            {text(ed, 'role', 'Role or business', 120, { placeholder: 'Founder, Demo Cafe' })}
        </Section>
    );
}

export function ContactSection({ ed }: { ed: CardEditorState }) {
    if (!ed.draft) return null;
    return (
        <Section title="Contact and social" description="Each one you fill in appears on your card and in the contact people save.">
            {text(ed, 'mobile_number', 'Phone number', 30, { placeholder: '9876543210', inputMode: 'tel', type: 'tel' })}
            {text(ed, 'email', 'E-mail', 160, { placeholder: 'you@example.com', inputMode: 'email', type: 'email' })}
            {text(ed, 'website', 'Website', 200, { placeholder: 'www.example.com', inputMode: 'url' })}
            {text(ed, 'instagram', 'Instagram', 100, { placeholder: '@yourname' })}
            {text(ed, 'location', 'Location', 200, { placeholder: 'Kochi, Kerala' })}
        </Section>
    );
}
