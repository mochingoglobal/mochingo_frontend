'use client';

import { Section } from './Field';
import { OptionControl } from './CustomiseSection';
import type { CardEditorState } from './useCardEditor';

/** The numbers shown on a card (for example "48K Followers"): its own step, so nobody has to hunt for it among the style settings. */
export default function StatsSection({ ed }: { ed: CardEditorState }) {
    const t = ed.selectedTemplate;
    const field = t?.option_fields.find((f) => f.type === 'stats');
    if (!t || !field) return null;
    const value = ed.selectedSettings.options[field.key];
    return (
        <Section title="Numbers on your card" description={`Show up to ${field.type === 'stats' ? field.maxItems : 3} numbers on your card, such as 48K Followers or 5 yrs Experience. You choose both the number and the label. Until you add yours, the preview shows placeholders, and visitors see nothing.`}>
            <OptionControl field={field} value={value} onChange={(v) => ed.update((d) => { if (!Array.isArray(v) || v.length === 0) delete d.settings[t.key].options[field.key]; else d.settings[t.key].options[field.key] = v; })} />
        </Section>
    );
}
