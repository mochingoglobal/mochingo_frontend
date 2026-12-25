'use client';

import { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { cardApiError, cardStudioApi } from '@/lib/cardStudioApi';
import { checkImageFile, IMAGE_TYPES, parseAspect } from '@/lib/imageUpload';
import ImageCropDialog from './ImageCropDialog';

/**
 * Upload, replace or remove one photo. After choosing a file the customer frames it in a crop box that has the shape
 * the template needs (the `aspect`), then it is uploaded to their own card folder on Cloudinary and only attached to
 * the card when they press Save changes.
 */
export default function ImageField({ label, help, aspect = '1:1', value, token, slot, templateKey, onChange, round = false, disabled = false, compact = false }: {
    label: string; help?: string; aspect?: string; value: string | null | undefined; token: string; slot: string; templateKey: string;
    onChange: (url: string | null) => void; round?: boolean; disabled?: boolean; compact?: boolean;
}) {
    const input = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const ratio = round ? 1 : parseAspect(aspect);
    const h = compact ? 64 : 92;
    const w = Math.round(Math.min(h * ratio, compact ? 96 : 132));

    const choose = (f?: File) => {
        if (input.current) input.current.value = '';
        if (!f) return;
        const problem = checkImageFile(f);
        setError(problem);
        if (!problem) setFile(f);
    };

    const upload = async (blob: Blob) => {
        setBusy(true);
        try {
            onChange(await cardStudioApi.uploadImage(token, slot, templateKey, blob));
            setError(null);
            setFile(null);
        } catch (err) {
            setFile(null);
            setError(cardApiError(err, 'We could not upload this photo. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <div className="flex items-center gap-3.5">
                <button type="button" onClick={() => input.current?.click()} disabled={busy || disabled} aria-label={value ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
                    style={{ width: w, height: h }} className={`relative shrink-0 overflow-hidden border border-[#DDD6CC] bg-[#F4F0EA] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed ${round ? 'rounded-full' : 'rounded-xl'}`}>
                    {busy ? <Loader2 className="animate-spin text-[#6B6560]" size={20} /> : value ? (
                        // eslint-disable-next-line @next/next/no-img-element -- remote customer photo
                        <img src={value} alt={label} className="w-full h-full object-cover" />
                    ) : <ImagePlus size={22} className="text-[#8E877F]" />}
                    {value && !busy && <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"><Camera size={12} /></span>}
                </button>
                <div className="min-w-0 flex-1">
                    <p className="text-[14.5px] font-bold text-[#111111]">{label}</p>
                    {help && <p className="text-[12.5px] text-[#6B6560] leading-snug">{help}</p>}
                    <div className="flex flex-wrap gap-x-2 gap-y-1 mt-2">
                        <button type="button" disabled={busy || disabled} onClick={() => input.current?.click()} className="h-10 px-4 rounded-lg bg-[#F1ECFF] text-[#4B22B5] text-[13.5px] font-bold disabled:opacity-50 cursor-pointer">{value ? 'Change photo' : 'Add photo'}</button>
                        {value && <button type="button" disabled={busy || disabled} onClick={() => onChange(null)} className="h-10 px-3 rounded-lg text-[13px] font-semibold text-[#6B6560] hover:text-red-600 flex items-center gap-1 disabled:opacity-50 cursor-pointer"><Trash2 size={14} />Remove</button>}
                    </div>
                </div>
                <input ref={input} type="file" accept={IMAGE_TYPES.join(',')} className="hidden" onChange={(e) => choose(e.target.files?.[0])} aria-label={`Choose ${label.toLowerCase()}`} />
            </div>
            {error && <p role="alert" className="text-[12.5px] text-red-600 mt-1.5">{error}</p>}
            {file && <ImageCropDialog file={file} aspect={ratio} round={round} title={`Frame your ${label.toLowerCase()}`} onCancel={() => setFile(null)} onDone={upload} />}
        </div>
    );
}
