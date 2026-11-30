'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MediaView } from '@/types/store.types';
import { friendlyError, type StoreClient } from '@/lib/storeApi';
import { focusRing } from '@/components/store/kit';
import ImageCropper from './ImageCropper';

type Purpose = 'product' | 'banner' | 'logo' | 'category';

/** Every photo is saved at one fixed shape. Products, logos and categories are square; banners are wide posters. */
const SHAPE: Record<Purpose, { ratio: number; width: number; aspect: string }> = {
    product: { ratio: 1, width: 1200, aspect: '1/1' },
    category: { ratio: 1, width: 800, aspect: '1/1' },
    logo: { ratio: 1, width: 600, aspect: '1/1' },
    banner: { ratio: 16 / 7, width: 1600, aspect: '16/7' },
};

interface Props {
    client: StoreClient;
    purpose: Purpose;
    images: MediaView[];
    max: number;
    onChange: (images: MediaView[]) => void;
    onError: (message: string) => void;
    label?: string;
}

/**
 * Pick photos, crop each one to the fixed shape, then upload. Photos added in this session and then removed are
 * deleted straight away; photos that were already saved are removed by the server when the item is saved.
 */
export default function ImageUploader({ client, purpose, images, max, onChange, onError, label = 'Add photo' }: Props) {
    const shape = SHAPE[purpose];
    const input = useRef<HTMLInputElement>(null);
    const fresh = useRef<Set<string>>(new Set());
    const latest = useRef(images);
    const [queue, setQueue] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        latest.current = images;
    });

    const pick = (files: FileList | null) => {
        // Copy first: the FileList is live and empties itself when the input is reset (which lets the same file be chosen again).
        const chosen = files ? Array.from(files) : [];
        if (input.current) input.current.value = '';
        if (!chosen.length) return;
        const ok = chosen.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
        if (!ok.length) return onError('Choose a JPEG, PNG or WebP image');
        const room = max - latest.current.length;
        if (room <= 0) return onError(`You can add up to ${max} photo${max === 1 ? '' : 's'} here.`);
        if (ok.length > room) onError(`Only ${room} more photo${room === 1 ? '' : 's'} fit here, so the rest were skipped.`);
        setQueue(ok.slice(0, room));
    };

    const uploadCropped = async (blob: Blob) => {
        setBusy(true);
        try {
            const media = await client.uploadImage(blob, purpose);
            fresh.current.add(media.id);
            latest.current = [...latest.current, media];
            onChange(latest.current);
        } catch (err) {
            onError(err instanceof Error && !('response' in err) ? err.message : friendlyError(err, 'Could not upload the photo.'));
        } finally {
            setBusy(false);
            setQueue((q) => q.slice(1)); // the next chosen photo opens for cropping
        }
    };

    const remove = (media: MediaView) => {
        onChange(images.filter((m) => m.id !== media.id));
        if (fresh.current.has(media.id)) {
            fresh.current.delete(media.id);
            client.deleteImage(media.id).catch(() => undefined);
        }
    };

    const current = queue[0];

    return (
        <div>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" style={max === 1 && shape.aspect !== '1/1' ? { gridTemplateColumns: '1fr' } : undefined}>
                {images.map((m, i) => (
                    <div key={m.id} className="relative overflow-hidden rounded-xl border border-white/12 bg-white/5" style={{ aspectRatio: shape.aspect }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.thumb} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                        <button
                            type="button"
                            onClick={() => remove(m)}
                            aria-label={`Remove photo ${i + 1}`}
                            className={cn('absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black', focusRing)}
                        >
                            <X className="h-4 w-4" />
                        </button>
                        {i === 0 && max > 1 && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white">Cover</span>}
                    </div>
                ))}
                {images.length < max && (
                    <button
                        type="button"
                        onClick={() => input.current?.click()}
                        disabled={busy}
                        className={cn('flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 text-xs font-semibold text-mochingo-warm-oat/75 transition-colors hover:border-mochingo-warm-oat/60 hover:text-mochingo-warm-oat disabled:opacity-60', focusRing)}
                        style={{ aspectRatio: shape.aspect, minHeight: 88 }}
                    >
                        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
                        {busy ? 'Uploading…' : label}
                    </button>
                )}
            </div>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} hidden onChange={(e) => pick(e.target.files)} />
            <p className="mt-2 text-xs text-mochingo-warm-oat/45">
                You crop each photo to {shape.ratio === 1 ? 'a square' : 'a wide poster shape'} before it uploads. JPEG, PNG or WebP, up to 3 MB.
            </p>

            {current && (
                <ImageCropper
                    key={`${current.name}-${current.size}-${current.lastModified}-${queue.length}`}
                    file={current}
                    ratio={shape.ratio}
                    outputWidth={shape.width}
                    title={queue.length > 1 ? `Crop photo (${queue.length} left)` : 'Crop photo'}
                    onCancel={() => setQueue([])}
                    onDone={uploadCropped}
                />
            )}
        </div>
    );
}
