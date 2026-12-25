export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_ORIGINAL_BYTES = 12 * 1024 * 1024;

/** Checks the file, then shrinks it to a JPEG of at most `maxPx` on the long side (the server accepts up to 2 MB). */
export const prepareImage = (file: File, maxPx = 1280, quality = 0.8): Promise<Blob> =>
    new Promise((resolve, reject) => {
        // Some systems give a file no type at all; the file name decides then, and decoding below is the real check.
        const known = IMAGE_TYPES.includes(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name));
        if (!known) return reject(new Error('Please choose a JPG, PNG or WebP photo.'));
        if (file.size > MAX_ORIGINAL_BYTES) return reject(new Error('This photo is too large. Please choose one under 12 MB.'));
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            const ratio = Math.min(maxPx / img.width, maxPx / img.height, 1);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * ratio);
            canvas.height = Math.round(img.height * ratio);
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Your browser could not prepare this photo.'));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Your browser could not prepare this photo.'))), 'image/jpeg', quality);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('This file could not be read as a photo.'));
        };
        img.src = url;
    });

/** "3:4" becomes 0.75 (width over height). Anything unreadable falls back to a square. */
export const parseAspect = (aspect?: string): number => {
    const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(aspect ?? '');
    const r = m ? Number(m[1]) / Number(m[2]) : 1;
    return Number.isFinite(r) && r > 0 ? r : 1;
};

/** Returns a message when the file cannot be used, or null when it can go on to the crop step. */
export const checkImageFile = (file: File): string | null => {
    const known = IMAGE_TYPES.includes(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name));
    if (!known) return 'Please choose a JPG, PNG or WebP photo.';
    if (file.size > MAX_ORIGINAL_BYTES) return 'This photo is too large. Please choose one under 12 MB.';
    return null;
};
