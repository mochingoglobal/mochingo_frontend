'use client';

/**
 * Edit one Smart QR: its link, design and download, plus scan numbers for the levels that include them.
 * Used by the customer dashboard and by the admin (for codes made on a customer's behalf).
 * The QR image encodes the permanent scan link, so changing the destination never changes the picture.
 */
import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Loader2, Save } from 'lucide-react';
import DesignStudio, { type LogoState } from '@/components/qr-generator/DesignStudio';
import DownloadPanel from '@/components/qr-generator/DownloadPanel';
import ExpandedPreview from '@/components/qr-generator/ExpandedPreview';
import MiniPreviewBar from '@/components/qr-generator/MiniPreviewBar';
import QrPreviewCard from '@/components/qr-generator/QrPreviewCard';
import useMediaQuery from '@/components/qr-generator/useMediaQuery';
import {
    DEFAULT_DESIGN, assessReliability, buildExportBlob, fileStem, renderDesign, triggerDownload,
    type ExportFormat, type QrDesign,
} from '@/lib/freeQr';
import { LEVEL_INFO, errorText, formatDateTime, type Analytics, type SmartQr } from '@/lib/smartQrApi';
import { restoreDesign } from '@/lib/smartQrDesign';
import ScanCharts from './ScanCharts';
import { ErrorNote, btnDark, btnLine, field, panel } from './ui';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const EXT: Record<ExportFormat, string> = { png: 'png', jpeg: 'jpg', pdf: 'pdf' };

const loadImage = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => (image.naturalWidth ? resolve(image) : reject(new Error('empty image')));
        image.onerror = () => reject(new Error('bad image'));
        image.src = url;
    });

interface Props {
    qr: SmartQr;
    /** An expired plan locks customer edits and downloads. */
    locked: boolean;
    save: (patch: Record<string, unknown>) => Promise<SmartQr>;
    loadAnalytics: (days: number) => Promise<Analytics>;
    onSaved: () => void;
    /** Extra actions beside the scan information (e.g. upgrade). */
    levelAction?: React.ReactNode;
}

export default function QrEditor({ qr, locked, save, loadAnalytics, onSaved, levelAction }: Props) {
    // Link and name
    const [label, setLabel] = useState(qr.label);
    const [url, setUrl] = useState(qr.destination_url);
    const [savedLink, setSavedLink] = useState({ label: qr.label, url: qr.destination_url });
    const [linkState, setLinkState] = useState<{ busy: boolean; error?: string; ok?: string }>({ busy: false });
    const [copied, setCopied] = useState(false);

    // Design
    const [design, setDesign] = useState<QrDesign>(() => restoreDesign(qr.design));
    const [logo, setLogo] = useState<LogoState | null>(null);
    const [logoError, setLogoError] = useState<string | null>(null);
    const [savedDesign, setSavedDesign] = useState(() => JSON.stringify(restoreDesign(qr.design)));
    const [logoChanged, setLogoChanged] = useState(false);
    const [designState, setDesignState] = useState<{ busy: boolean; error?: string; ok?: boolean }>({ busy: false });

    const [downloading, setDownloading] = useState<ExportFormat | null>(null);
    const [downloadMessage, setDownloadMessage] = useState<{ kind: 'ok' | 'error'; text: string; key: string } | null>(null);

    const isDesktop = useMediaQuery('(min-width: 1024px)');
    const [previewInView, setPreviewInView] = useState(true);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (!qr.logo_data_url) return;
        let cancelled = false;
        loadImage(qr.logo_data_url)
            .then((image) => !cancelled && setLogo({ name: 'Your logo', url: qr.logo_data_url!, image }))
            .catch(() => !cancelled && setLogoError('The saved logo could not be loaded.'));
        return () => { cancelled = true; };
    }, [qr.logo_data_url]);

    useEffect(() => {
        const el = document.getElementById('step-preview');
        if (!el) return;
        const observer = new IntersectionObserver(([entry]) => setPreviewInView(entry.isIntersecting), { rootMargin: '-72px 0px 0px 0px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const art = useMemo<{ canvas: HTMLCanvasElement } | { error: string }>(() => {
        try {
            return { canvas: renderDesign(qr.scan_url, { ...design, size: 640 }, logo?.image ?? null) };
        } catch (err) {
            return { error: (err as Error).message || 'Could not draw this QR code.' };
        }
    }, [qr.scan_url, design, logo]);
    const artCanvas = 'canvas' in art ? art.canvas : null;
    const artError = 'error' in art ? art.error : null;
    const reliability = useMemo(() => assessReliability(design, !!logo), [design, logo]);
    const artKey = `${logo?.url.length ?? 0}|${JSON.stringify(design)}`;

    const linkDirty = label !== savedLink.label || url !== savedLink.url;
    const designDirty = logoChanged || JSON.stringify(design) !== savedDesign;
    const miniVisible = !!artCanvas && !previewInView && !isDesktop;

    const saveLink = async (e: React.FormEvent) => {
        e.preventDefault();
        setLinkState({ busy: true });
        try {
            const updated = await save({ label, destination_url: url });
            setLabel(updated.label);
            setUrl(updated.destination_url);
            setSavedLink({ label: updated.label, url: updated.destination_url });
            setLinkState({ busy: false, ok: 'Saved. Your printed QR code now uses this.' });
            onSaved();
        } catch (err) {
            setLinkState({ busy: false, error: errorText(err) });
        }
    };

    const saveDesign = async () => {
        setDesignState({ busy: true });
        try {
            await save({ design, ...(logoChanged ? { logo_data_url: logo?.url ?? null } : {}) });
            setSavedDesign(JSON.stringify(design));
            setLogoChanged(false);
            setDesignState({ busy: false, ok: true });
            onSaved();
        } catch (err) {
            setDesignState({ busy: false, error: errorText(err) });
        }
    };

    const handleLogoFile = (file: File) => {
        setLogoError(null);
        if (!LOGO_TYPES.includes(file.type)) return setLogoError('Please choose a PNG, JPG, WebP or SVG image.');
        if (file.size > MAX_LOGO_BYTES) return setLogoError('That image is larger than 2 MB. Please choose a smaller one.');
        const reader = new FileReader();
        reader.onerror = () => setLogoError('We could not read that file. Please try another image.');
        reader.onload = () => {
            const dataUrl = String(reader.result);
            loadImage(dataUrl)
                .then((image) => {
                    setLogo({ name: file.name, url: dataUrl, image });
                    setLogoChanged(true);
                })
                .catch(() => setLogoError('We could not read that image. Please try another one.'));
        };
        reader.readAsDataURL(file);
    };

    const removeLogo = () => {
        setLogo(null);
        setLogoError(null);
        setLogoChanged(true);
    };

    const resetDesign = () => {
        setDesign(DEFAULT_DESIGN);
        if (logo) removeLogo();
    };

    const download = async (format: ExportFormat) => {
        setDownloading(format);
        setDownloadMessage(null);
        try {
            const canvas = renderDesign(qr.scan_url, design, logo?.image ?? null);
            triggerDownload(await buildExportBlob(canvas, format, qr.scan_url), `${fileStem(qr.scan_url)}.${EXT[format]}`);
            setDownloadMessage({ kind: 'ok', text: `Your ${format.toUpperCase()} file has been downloaded.`, key: artKey });
        } catch (err) {
            setDownloadMessage({ kind: 'error', text: (err as Error).message || 'The download did not work.', key: artKey });
        } finally {
            setDownloading(null);
        }
    };

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(qr.scan_url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
                {/* Phones: preview first, so changes are visible while editing. */}
                <div className="contents lg:col-start-2 lg:row-start-1 lg:block lg:space-y-4 lg:self-start lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:[scrollbar-width:none]">
                    <div className="order-1 lg:order-none">
                        <QrPreviewCard art={artCanvas} error={artError} encoded={qr.scan_url} generating={false} reliability={reliability} onResetDesign={resetDesign} encodedLabel="Scan link:" />
                    </div>
                    <div className="order-3 lg:order-none">
                        <DownloadPanel
                            disabled={locked || !!artError}
                            downloading={downloading}
                            onDownload={download}
                            message={downloadMessage?.key === artKey ? downloadMessage : null}
                            sizePx={design.size}
                        />
                    </div>
                </div>

                <div className="order-2 min-w-0 space-y-5 lg:order-none lg:col-start-1 lg:row-start-1">
                    <form onSubmit={saveLink} className={`${panel} space-y-4`}>
                        <h2 className="text-xl font-black tracking-tight">Where it opens</h2>
                        <label className="block text-sm font-semibold">
                            Name
                            <input required maxLength={80} disabled={locked} className={`${field} mt-1.5`} value={label} onChange={(e) => { setLabel(e.target.value); setLinkState({ busy: false }); }} />
                        </label>
                        <label className="block text-sm font-semibold">
                            Destination link (change it any time)
                            <input required disabled={locked} inputMode="url" autoCapitalize="off" spellCheck={false} className={`${field} mt-1.5`} value={url} onChange={(e) => { setUrl(e.target.value); setLinkState({ busy: false }); }} />
                        </label>
                        {linkState.error && <ErrorNote>{linkState.error}</ErrorNote>}
                        <div className="flex flex-wrap items-center gap-3">
                            <button type="submit" disabled={locked || linkState.busy || !linkDirty} className={btnDark}>
                                {linkState.busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />} Save link
                            </button>
                            <p role="status" className="text-sm font-semibold">{linkState.ok}</p>
                        </div>
                        <div className="border-t border-mochingo-rich-black/10 pt-4 text-sm">
                            <p className="text-mochingo-rich-black/60">The QR code always contains this permanent scan link:</p>
                            <p className="mt-1 flex flex-wrap items-center gap-2">
                                <span className="break-all font-bold">{qr.scan_url}</span>
                                <button type="button" onClick={copy} className={`${btnLine} !min-h-[36px] !px-3`}>
                                    {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {copied ? 'Copied' : 'Copy'}
                                </button>
                            </p>
                        </div>
                    </form>

                    <section className={`${panel} flex flex-wrap items-center justify-between gap-4`}>
                        <div>
                            <p className="text-sm text-mochingo-rich-black/60">{LEVEL_INFO[qr.level].name} QR</p>
                            {qr.scan_count === null ? (
                                <p className="mt-1 max-w-sm font-semibold">Scans are not counted on a Basic QR. Upgrade to start counting.</p>
                            ) : (
                                <p className="mt-1">
                                    <strong className="text-4xl font-black tracking-tighter">{qr.scan_count}</strong> total scans
                                    {qr.last_scanned_at && <span className="block text-sm text-mochingo-rich-black/60">Last scan: {formatDateTime(qr.last_scanned_at)}</span>}
                                </p>
                            )}
                        </div>
                        {levelAction}
                    </section>

                    {qr.level === 'analytics' && <ScanCharts queryKey={qr.id} load={loadAnalytics} />}

                    {!locked && (
                        <>
                            <DesignStudio
                                miniBarVisible={miniVisible}
                                design={design}
                                onChange={(p) => { setDesign((d) => ({ ...d, ...p })); setDesignState({ busy: false }); }}
                                onResetAll={resetDesign}
                                logo={logo}
                                logoError={logoError}
                                onLogoFile={handleLogoFile}
                                onLogoRemove={removeLogo}
                                generated
                            />
                            <div className="flex flex-wrap items-center gap-3">
                                <button type="button" onClick={saveDesign} disabled={designState.busy || !designDirty} className={btnDark}>
                                    {designState.busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />} Save design
                                </button>
                                <p role="status" className="text-sm font-semibold">
                                    {designDirty ? 'Design changes are not saved yet.' : designState.ok ? 'Design saved.' : ''}
                                </p>
                            </div>
                            {designState.error && <ErrorNote>{designState.error}</ErrorNote>}
                        </>
                    )}
                </div>
            </div>

            {miniVisible && artCanvas && (
                <MiniPreviewBar
                    art={artCanvas}
                    level={reliability.level}
                    onExpand={() => setExpanded(true)}
                    onDownload={() => document.getElementById('step-download')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                />
            )}
            {expanded && artCanvas && (
                <ExpandedPreview src={artCanvas.toDataURL('image/png')} alt={`Large QR code for ${qr.label}`} onClose={() => setExpanded(false)} />
            )}
        </>
    );
}
