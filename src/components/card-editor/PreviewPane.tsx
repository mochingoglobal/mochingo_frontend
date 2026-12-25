'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Monitor, Smartphone, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { PublicCardProfile } from '@/lib/publicCard';
import { PREVIEW_RENDERERS } from '../public-card/renderers/previewRenderers';
import { SHOWCASE_VIEWS } from '../public-card/showcase';
import type { CardActions } from '../public-card/useCardActions';
import type { CardDesignData } from '@/types/card-design.types';
import type { OwnerShowcaseItem, PublicShowcaseItem, ShowcaseHeader } from '@/types/card-showcase.types';
import type { CatalogTemplate } from '@/types/card-studio.types';

const NO_ACTIONS: CardActions = { saveContact: () => undefined, share: async () => undefined, shareOpen: false, closeShare: () => undefined };
const DESKTOP_WIDTH = 1100;
const MOBILE_WIDTH = 390;

export type PreviewPage = 'profile' | 'showcase';

/** The showcase pages as visitors will see them, drawn from the owner's current items (only the visible ones). */
function ShowcasePreview({ card, template, design, items, token, link, onProfile }: { card: PublicCardProfile; template: CatalogTemplate; design: CardDesignData; items: OwnerShowcaseItem[]; token: string; link?: string; onProfile: () => void }) {
    const [openId, setOpenId] = useState<string | null>(null);
    const views = SHOWCASE_VIEWS[template.key];
    const options = design.options as Record<string, string | undefined>;
    const header: ShowcaseHeader = useMemo(() => ({
        template_key: template.key,
        card: { qr_token: token, name: card.name ?? '', role: card.role ?? '', location: card.location ?? '', photo_url: card.photo_url ?? null },
        design,
        showcase: { title: options.showcase_title || template.showcase?.label || 'Showcase', label: template.showcase?.label ?? 'Showcase' },
        cta: options.cta_show === 'hide' ? null : { label: options.cta_label || template.showcase?.default_cta || 'Enquire', url: '#' },
    }), [card, design, options.showcase_title, options.cta_label, options.cta_show, template, token]);
    const visible = useMemo<PublicShowcaseItem[]>(() => items.filter((i) => i.visible && (!link || !i.link_id || i.link_id === link)).map((i) => ({
        id: i.id, title: i.title, description: i.description, category: i.category, price: i.price, images: i.images, featured: i.featured,
        cta: { label: i.enquiry_label || header.cta?.label || 'Enquire', url: '#' },
    })), [items, link, header.cta?.label]);
    if (!views) return <p className="p-6 text-sm text-black/60">This template has no showcase page yet.</p>;
    const open = (item: PublicShowcaseItem) => ({ onClick: () => setOpenId(item.id) });
    const item = visible.find((i) => i.id === openId);
    return (
        <div className="@container min-h-full flex flex-col" data-testid="showcase-preview">
            {item ? (
                <views.Detail header={header} items={visible} item={item} back={{ onClick: () => setOpenId(null) }} open={open} preview />
            ) : (
                <views.List header={header} items={visible} back={{ onClick: onProfile }} open={open} preview />
            )}
        </div>
    );
}

/** What the public would get: the template's colours with the customer's choices on top, and only links that are live. */
export const buildPreviewDesign = (template: CatalogTemplate, settings: CardDesignData): CardDesignData => ({
    theme: { ...template.default_theme, ...settings.theme },
    images: settings.images,
    options: settings.options,
    links: settings.links.filter((l) => l.visible && (l.kind === 'external' || (template.renderer_ready && Boolean(template.showcase))))
        .map((l) => (l.kind === 'showcase' ? { ...l, url: `/card/preview/showcase?link=${l.id}` } : l)),
});

/** One page of a template (profile or showcase) drawn the way visitors get it. */
export function PreviewContent({ card, template, design, token, showing, items, link, onProfile, onOpenShowcase }: { card: PublicCardProfile; template: CatalogTemplate; design: CardDesignData; token: string; showing: PreviewPage; items: OwnerShowcaseItem[]; link?: string; onProfile: () => void; onOpenShowcase?: (link?: string) => void }) {
    const Renderer = PREVIEW_RENDERERS[template.key];
    // Taps work like on the real card: a "My projects" button opens the projects page of that button, a web address opens in a new tab.
    const tap = (e: React.MouseEvent) => {
        const a = (e.target as HTMLElement).closest('a');
        if (!a) return;
        e.preventDefault();
        const href = a.getAttribute('href') ?? '';
        if (href.startsWith('/card/preview/showcase')) onOpenShowcase?.(new URLSearchParams(href.split('?')[1] ?? '').get('link') ?? undefined);
        else if (/^https?:\/\//i.test(href)) window.open(href, '_blank', 'noopener,noreferrer');
    };
    return showing === 'showcase'
        ? <ShowcasePreview card={card} template={template} design={design} items={items} token={token} link={link} onProfile={onProfile} />
        : <div className="@container min-h-full flex flex-col" onClickCapture={tap}>{Renderer && <Renderer card={card} design={design} actions={NO_ACTIONS} token={token} preview />}</div>;
}

/** A template at the real size of a phone or a computer, over the whole window. Esc or Close to leave. */
export function FullScreenPreview({ card, template, settings, token, items = [], page = 'profile', initialDevice = 'desktop', onClose }: {
    card: PublicCardProfile; template: CatalogTemplate; settings: CardDesignData; token: string; items?: OwnerShowcaseItem[]; page?: PreviewPage; initialDevice?: 'mobile' | 'desktop'; onClose: () => void;
}) {
    const [device, setDevice] = useState<'mobile' | 'desktop'>(initialDevice);
    const [showing, setShowing] = useState<PreviewPage>(template.showcase ? page : 'profile');
    const [link, setLink] = useState<string | undefined>();
    const design = useMemo(() => buildPreviewDesign(template, settings), [template, settings]);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
    }, [onClose]);
    const content = <PreviewContent card={card} template={template} design={design} token={token} showing={showing} items={items} link={link} onProfile={() => setShowing('profile')} onOpenShowcase={(l) => { setLink(l); setShowing('showcase'); }} />;
    if (typeof document === 'undefined') return null;
    return createPortal(
        <div className="fixed inset-0 z-[1300] bg-[#14121C] flex flex-col" role="dialog" aria-modal="true" aria-label="Full screen preview">
            <div className="h-14 shrink-0 px-4 flex items-center justify-between gap-3 text-white">
                <p className="text-[14px] font-bold truncate">Preview · {template.name}<span className="hidden sm:inline font-normal text-white/60"> · exactly as visitors see it (press Esc to close)</span></p>
                <div className="flex items-center gap-2">
                    {template.showcase && (
                        <div className="hidden sm:inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Page">
                            {(['profile', 'showcase'] as const).map((p) => <button key={p} type="button" aria-pressed={showing === p} onClick={() => { setLink(undefined); setShowing(p); }} className={`h-9 px-3 rounded-full text-[13px] font-semibold cursor-pointer ${showing === p ? 'bg-white text-[#14121C]' : 'text-white'}`}>{p === 'profile' ? 'Profile' : template.showcase!.label}</button>)}
                        </div>
                    )}
                    <div className="inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Full screen preview size">
                        {([['mobile', Smartphone, 'Mobile'], ['desktop', Monitor, 'Desktop']] as const).map(([key, Icon, label]) => (
                            <button key={key} type="button" aria-pressed={device === key} onClick={() => setDevice(key)} className={`h-9 px-3 rounded-full text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer ${device === key ? 'bg-white text-[#14121C]' : 'text-white'}`}><Icon size={14} />{label}</button>
                        ))}
                    </div>
                    <button type="button" onClick={onClose} className="h-9 px-4 rounded-full bg-white text-[#14121C] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"><X size={15} />Close</button>
                </div>
            </div>
            <div className="flex-1 min-h-0 flex justify-center">
                {device === 'desktop' ? (
                    <div className="w-full h-full overflow-y-auto bg-white" data-testid="preview-full-desktop">{content}</div>
                ) : (
                    <div className="h-full pb-3"><div className="h-full overflow-y-auto rounded-[32px] border-[8px] border-[#2A2833] bg-white" style={{ width: MOBILE_WIDTH }} data-testid="preview-full-mobile">{content}</div></div>
                )}
            </div>
        </div>, document.body);
}

/** A small live picture of a template: the real design drawn at phone width and scaled down. Not clickable. */
export function LiveThumb({ card, template, settings, token }: { card: PublicCardProfile; template: CatalogTemplate; settings: CardDesignData; token: string }) {
    const box = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0.7);
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setScale(el.clientWidth / MOBILE_WIDTH));
        ro.observe(el);
        setScale(el.clientWidth / MOBILE_WIDTH);
        return () => ro.disconnect();
    }, []);
    const design = useMemo(() => buildPreviewDesign(template, settings), [template, settings]);
    return (
        <div ref={box} className="relative w-full aspect-[3/4] overflow-hidden rounded-xl border border-[#E5DFD4] bg-white pointer-events-none select-none" aria-hidden>
            <div className="origin-top-left" style={{ width: MOBILE_WIDTH, transform: `scale(${scale})` }}>
                <PreviewContent card={card} template={template} design={design} token={token} showing="profile" items={[]} onProfile={() => undefined} />
            </div>
        </div>
    );
}

/** The card (or its showcase pages) exactly as visitors will see it, in a phone or a desktop frame, updating as the customer types. */
export default function PreviewPane({ card, template, settings, token, fill = false, page = 'profile', onPageChange, showcaseItems = [] }: {
    card: PublicCardProfile; template: CatalogTemplate; settings: CardDesignData; token: string; fill?: boolean;
    page?: PreviewPage; onPageChange?: (p: PreviewPage) => void; showcaseItems?: OwnerShowcaseItem[];
}) {
    const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
    const [full, setFull] = useState(false);
    const [link, setLink] = useState<string | undefined>();
    const box = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState({ w: 400, h: 600 });

    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
        ro.observe(el);
        setSize({ w: el.clientWidth, h: el.clientHeight });
        return () => ro.disconnect();
    }, []);

    const design = useMemo(() => buildPreviewDesign(template, settings), [template, settings]);

    const hasShowcase = Boolean(template.showcase);
    const showing: PreviewPage = hasShowcase ? page : 'profile';
    const scale = device === 'desktop' ? Math.min(1, (size.w - 8) / DESKTOP_WIDTH) : 1;
    const frameH = Math.max(320, size.h - 4);

    const content = <PreviewContent card={card} template={template} design={design} token={token} showing={showing} items={showcaseItems} link={link} onProfile={() => onPageChange?.('profile')} onOpenShowcase={(l) => { setLink(l); onPageChange?.('showcase'); }} />;

    return (
        <div className={`flex flex-col ${fill ? 'h-full' : 'h-[640px]'}`}>
            <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                {hasShowcase ? (
                    <div className="inline-flex rounded-full bg-white border border-[#DDD6CC] p-0.5" role="group" aria-label="Preview page">
                        {(['profile', 'showcase'] as const).map((p) => (
                            <button key={p} type="button" aria-pressed={showing === p} onClick={() => { setLink(undefined); onPageChange?.(p); }} className={`h-8 px-3 rounded-full text-[12.5px] font-semibold cursor-pointer ${showing === p ? 'bg-[#EFE9FF] text-[#4B22B5]' : 'text-[#3A352F]'}`}>{p === 'profile' ? 'Profile' : template.showcase!.label}</button>
                        ))}
                    </div>
                ) : <span className="text-[13px] font-bold text-[#3A352F]">Live preview · {template.name}</span>}
                <div className="flex items-center gap-2">
                <button type="button" onClick={() => setFull(true)} className="h-9 px-3 rounded-full bg-white border border-[#DDD6CC] text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer" aria-label="Open full screen preview"><Maximize2 size={14} />Full screen</button>
                <div className="inline-flex rounded-full bg-white border border-[#DDD6CC] p-0.5" role="group" aria-label="Preview size">
                    {([['mobile', Smartphone, 'Mobile'], ['desktop', Monitor, 'Desktop']] as const).map(([key, Icon, label]) => (
                        <button key={key} type="button" aria-pressed={device === key} onClick={() => setDevice(key)} className={`h-8 px-3 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer ${device === key ? 'bg-[#5B2FD0] text-white' : 'text-[#3A352F]'}`}><Icon size={14} />{label}</button>
                    ))}
                </div>
                </div>
            </div>
            <div ref={box} className="flex-1 min-h-0 rounded-2xl bg-[#E9E5F3] p-1 overflow-hidden flex justify-center">
                {device === 'mobile' ? (
                    <div className="h-full overflow-y-auto rounded-[28px] border-[6px] border-[#1B1B1F] bg-white shadow-xl" style={{ width: Math.min(MOBILE_WIDTH, size.w - 8) }} data-testid="preview-mobile">{content}</div>
                ) : (
                    <div className="relative overflow-hidden rounded-xl border border-[#CFC8E4] bg-white shadow-xl" style={{ width: DESKTOP_WIDTH * scale, height: frameH }} data-testid="preview-desktop">
                        <div className="origin-top-left overflow-y-auto" style={{ width: DESKTOP_WIDTH, height: frameH / scale, transform: `scale(${scale})` }}>{content}</div>
                    </div>
                )}
            </div>
            {full && <FullScreenPreview card={card} template={template} settings={settings} token={token} items={showcaseItems} page={showing} initialDevice={device === 'mobile' && size.w < 700 ? 'mobile' : 'desktop'} onClose={() => setFull(false)} />}
        </div>
    );
}
