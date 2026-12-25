'use client';

import { contrastRatio, isHex, MIN_TEXT_CONTRAST } from '@/lib/colour';
import ColourField from './ColourField';
import { Section } from './Field';
import type { CardEditorState } from './useCardEditor';

const LABELS: Record<string, string> = { accent: 'Accent colour', background: 'Background colour', text: 'Text colour' };

/** Colours the selected template supports, with presets and a custom colour. Text contrast is checked as you choose. */
export default function AppearanceSection({ ed }: { ed: CardEditorState }) {
    const t = ed.selectedTemplate;
    if (!t || !ed.draft) return null;
    const settings = ed.selectedSettings;
    const theme = { ...t.default_theme, ...settings.theme };
    const classic = t.key === 'classic';
    const ratio = theme.text && theme.background && isHex(theme.text) && isHex(theme.background) ? contrastRatio(theme.text, theme.background) : null;

    return (
        <Section title={classic ? 'Card colour' : 'Appearance'} description={classic ? 'The colour of your buttons, icons and background tint.' : `Colours for ${t.name}. Each template remembers its own.`}>
            {t.theme_keys.map((key) => (
                <ColourField key={key} label={classic ? 'Card colour' : LABELS[key] ?? key} value={theme[key] ?? ''} presets={t.presets[key] ?? []} isCustom={Boolean(settings.theme[key])}
                    onChange={(hex) => ed.update((d) => { d.settings[t.key].theme[key] = hex; })}
                    onReset={() => ed.update((d) => { delete d.settings[t.key].theme[key]; })} />
            ))}
            {ratio !== null && (
                <p className={`text-[12.5px] rounded-lg px-3 py-2 ${ratio >= MIN_TEXT_CONTRAST ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700 font-semibold'}`} role={ratio < MIN_TEXT_CONTRAST ? 'alert' : undefined}>
                    {ratio >= MIN_TEXT_CONTRAST ? `Text is easy to read (contrast ${ratio.toFixed(1)}:1).` : `Text is hard to read on this background (contrast ${ratio.toFixed(1)}:1, needs ${MIN_TEXT_CONTRAST}:1). Choose colours that are further apart.`}
                </p>
            )}
        </Section>
    );
}
