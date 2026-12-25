'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { cardApiError } from '@/lib/cardStudioApi';

export type SwitchChoice = 'use' | 'keep' | 'delete';

/**
 * Asked when the customer picks a different template and the old one holds photos. Use them in the new one, keep them
 * saved with the old one (they can switch back), or delete them for good (also from the image storage).
 */
export default function SwitchPhotosDialog({ from, to, photos, usable, deleteBlocked, onChoose, onCancel }: {
    from: string; to: string; photos: string[]; usable: number; deleteBlocked: boolean;
    onChoose: (c: SwitchChoice) => Promise<void> | void; onCancel: () => void;
}) {
    const [choice, setChoice] = useState<SwitchChoice>(usable > 0 ? 'use' : 'keep');
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    if (typeof document === 'undefined') return null;
    const run = async () => {
        setBusy(true);
        setError(null);
        try { await onChoose(choice); } catch (e) { setError(cardApiError(e, 'We could not do that. Please try again.')); setBusy(false); setConfirming(false); }
    };
    const options: { key: SwitchChoice; title: string; sub: string; off?: boolean }[] = [
        ...(usable > 0 ? [{ key: 'use' as const, title: `Use my photos in ${to}`, sub: `${usable} of your ${from} ${usable === 1 ? 'photo fits' : 'photos fit'} ${to}. They stay saved in ${from} too.` }] : []),
        { key: 'keep', title: `Keep them saved in ${from}`, sub: `${to} starts with empty photo spots. Your ${from} photos are waiting if you switch back.` },
        { key: 'delete', title: `Delete my ${from} photos`, sub: deleteBlocked ? `${from} is live on your card, so its photos cannot be deleted yet. Publish ${to} first.` : 'Removes them for good, including the stored files. Your name, details and links stay.', off: deleteBlocked },
    ];
    return createPortal(
        <div className="fixed inset-0 z-[1400] bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="What should happen to your photos?">
            <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
                <h2 className="text-[18px] font-extrabold">What about your {from} photos?</h2>
                <p className="text-[13.5px] text-[#6B6560] mt-1">You are switching to {to}. Choose what happens to the photos you added to {from}.</p>
                <div className="flex gap-2 mt-3 overflow-x-auto" aria-hidden>
                    {photos.slice(0, 6).map((u) => (
                        // eslint-disable-next-line @next/next/no-img-element -- the customer's own photo
                        <img key={u} src={u} alt="" className="w-14 h-14 rounded-lg object-cover border border-[#E5DFD4] shrink-0" />
                    ))}
                    {photos.length > 6 && <span className="w-14 h-14 rounded-lg bg-[#F4F0EA] text-[12px] font-bold flex items-center justify-center shrink-0">+{photos.length - 6}</span>}
                </div>
                <div className="grid gap-2 mt-4" role="radiogroup" aria-label="Photos">
                    {options.map((o) => {
                        const on = choice === o.key;
                        return (
                            <button key={o.key} type="button" role="radio" aria-checked={on} disabled={o.off || busy} onClick={() => { setChoice(o.key); setConfirming(false); }} className={`flex items-start gap-3 text-left rounded-xl border px-3.5 py-3 transition ${o.off ? 'opacity-50 cursor-not-allowed border-[#E5E0DA]' : 'cursor-pointer'} ${on ? 'border-[#5B2FD0] bg-[#F7F4FF] ring-2 ring-[#5B2FD0]/20' : 'border-[#DDD6CC] bg-white'}`}>
                                <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'border-[#5B2FD0]' : 'border-[#BDB5AA]'}`}>{on && <span className="w-2.5 h-2.5 rounded-full bg-[#5B2FD0]" />}</span>
                                <span><span className={`block text-[14.5px] font-bold ${o.key === 'delete' && !o.off ? 'text-red-700' : ''}`}>{o.title}</span><span className="block text-[12.5px] text-[#6B6560] mt-0.5">{o.sub}</span></span>
                            </button>
                        );
                    })}
                </div>
                {choice === 'delete' && confirming && <p className="mt-3 text-[13px] text-red-800 bg-red-50 rounded-lg px-3 py-2" role="alert">This cannot be undone. Press the red button again to delete {from} photos forever.</p>}
                {error && <p className="mt-3 text-[13px] text-red-700 bg-red-50 rounded-lg px-3 py-2" role="alert">{error}</p>}
                <div className="flex gap-2 mt-4">
                    <button type="button" onClick={onCancel} disabled={busy} className="h-12 px-5 rounded-xl border border-[#DDD6CC] font-bold text-[14.5px] cursor-pointer disabled:opacity-50">Cancel</button>
                    <button type="button" disabled={busy} onClick={() => { if (choice === 'delete' && !confirming) setConfirming(true); else void run(); }} className={`flex-1 h-12 rounded-xl text-white font-bold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${choice === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-[#5B2FD0] hover:bg-[#4B22B5]'}`}>
                        {busy && <Loader2 size={16} className="animate-spin" />}{choice === 'delete' ? (confirming ? 'Yes, delete forever' : `Delete and switch to ${to}`) : choice === 'use' ? `Use photos and switch` : `Keep and switch`}
                    </button>
                </div>
            </div>
        </div>, document.body);
}
