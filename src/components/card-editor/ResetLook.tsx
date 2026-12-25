'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CardEditorState } from './useCardEditor';

/**
 * Puts the selected template back to how it was designed: colours, style choices (the "pick one" settings) and the
 * text style of photo buttons. Everything the customer wrote or uploaded stays: name, details, photos, button names
 * and addresses, initials and other typed text.
 */
export default function ResetLook({ ed }: { ed: CardEditorState }) {
    const t = ed.selectedTemplate;
    const [asking, setAsking] = useState(false);
    if (!t || !ed.draft) return null;
    const s = ed.selectedSettings;
    const styled = Object.keys(s.theme).length > 0
        || t.option_fields.some((f) => (f.type === 'select' || f.type === 'multiselect' || (f.type === 'text' && f.format === 'hex')) && s.options[f.key] !== undefined)
        || s.links.some((l) => l.text_style);
    const reset = () => {
        ed.update((d) => {
            const cur = d.settings[t.key];
            cur.theme = {};
            for (const f of t.option_fields) if (f.type === 'select' || f.type === 'multiselect' || (f.type === 'text' && f.format === 'hex')) delete cur.options[f.key];
            for (const l of cur.links) delete l.text_style;
        });
        setAsking(false);
    };
    return (
        <section className="rounded-2xl border border-[#E5E0F2] bg-white p-4 sm:p-5">
            <h2 className="text-[16px] font-bold">Start the look again</h2>
            <p className="text-[13px] text-[#6B6560] mt-1">Puts the colours, fonts and style choices of {t.name} back to the original design. Your name, details, photos, button names and links stay exactly as they are.</p>
            {asking ? (
                <div className="mt-3 flex flex-wrap items-center gap-2" role="alert">
                    <button type="button" onClick={reset} className="h-10 px-4 rounded-full bg-[#5B2FD0] text-white text-[13.5px] font-bold cursor-pointer">Yes, reset the look</button>
                    <button type="button" onClick={() => setAsking(false)} className="h-10 px-4 rounded-full border border-[#DDD6CC] text-[13.5px] font-semibold cursor-pointer">Keep my look</button>
                </div>
            ) : (
                <button type="button" disabled={!styled} onClick={() => setAsking(true)} className="mt-3 h-10 px-4 rounded-full border border-[#DDD6CC] text-[13.5px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"><RotateCcw size={15} />{styled ? 'Reset to original look' : 'Already the original look'}</button>
            )}
            <p className="text-[12px] text-[#6B6560] mt-2">Nothing changes on your live card until you press Save changes.</p>
        </section>
    );
}
