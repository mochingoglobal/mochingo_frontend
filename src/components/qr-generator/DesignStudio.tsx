'use client';

import { useState } from 'react';
import {
    Frame, ImagePlus, LayoutGrid, Palette, RotateCcw, Shapes, SlidersHorizontal, Sparkles, Trash2, Upload,
} from 'lucide-react';
import {
    DEFAULT_DESIGN, FRAME_TEXT_MAX, LOGO_SIZE_MAX, LOGO_SIZE_MIN, MARGIN_MAX, MARGIN_MIN, SIZE_MAX, SIZE_MIN,
    DOT_SCALE_MIN, STYLE_PRESETS, currentPreset, effectiveErrorLevel,
    type DotStyle, type EyeBallStyle, type EyeFrameStyle, type FrameStyle, type QrDesign, type QrErrorLevel, type StylePreset,
} from '@/lib/freeQr';
import QrThumb from './QrThumb';
import { Collapsible, HexField, Note, OptionButton, OptionGroup, RangeField, SwitchRow, studioFocus } from './controls';

export interface LogoState {
    name: string;
    /** Data URL shown in the studio preview. */
    url: string;
    /** Decoded image used when drawing the QR. */
    image: HTMLImageElement;
}

interface Props {
    design: QrDesign;
    onChange: (patch: Partial<QrDesign>) => void;
    onResetAll: () => void;
    logo: LogoState | null;
    logoError: string | null;
    onLogoFile: (file: File) => void;
    onLogoRemove: () => void;
    /** True once a QR has been generated; before that, changes cannot be seen yet. */
    generated: boolean;
}

type SectionId = 'style' | 'colours' | 'logo' | 'frame' | 'shape' | 'effects';

const SECTIONS: { id: SectionId; label: string; blurb: string; icon: React.ReactNode }[] = [
    { id: 'style', label: 'Style', blurb: 'Pick the overall look of your QR code', icon: <LayoutGrid size={18} /> },
    { id: 'colours', label: 'Colours', blurb: 'Choose the code and background colours', icon: <Palette size={18} /> },
    { id: 'logo', label: 'Logo', blurb: 'Add your own logo in the centre', icon: <ImagePlus size={18} /> },
    { id: 'frame', label: 'Frame', blurb: 'Add a frame with a call to action', icon: <Frame size={18} /> },
    { id: 'shape', label: 'Shape', blurb: 'Fine-tune dots and corner squares', icon: <Shapes size={18} /> },
    { id: 'effects', label: 'Effects', blurb: 'Rounded corners, outline and shadow', icon: <Sparkles size={18} /> },
];

const COLOUR_PRESETS: { name: string; fg: string; bg: string }[] = [
    { name: 'Classic black', fg: '#000000', bg: '#FFFFFF' },
    { name: 'Mochingo', fg: '#000000', bg: '#F2EDE7' },
    { name: 'Charcoal', fg: '#2B2B2B', bg: '#F5F1EB' },
    { name: 'Espresso', fg: '#3B2A20', bg: '#F5F1EB' },
    { name: 'Midnight', fg: '#14213D', bg: '#FFFFFF' },
    { name: 'Forest', fg: '#1B4332', bg: '#F1F5EE' },
];

const FRAME_COLOURS = ['#000000', '#14213D', '#1B4332', '#3B2A20', '#B23A48'];
const CTA_SUGGESTIONS = ['Scan me', 'Scan for the menu', 'Leave a review', 'Follow us'];

// ─── Panels ──────────────────────────────────────────────────────────────────

const PRESET_COPY: Record<StylePreset, { label: string; sub: string }> = {
    classic: { label: 'Classic', sub: 'Sharp squares' },
    dotted: { label: 'Dotted', sub: 'Round dots' },
    rounded: { label: 'Rounded', sub: 'Soft squares' },
    fluid: { label: 'Fluid', sub: 'Flowing shapes' },
};

function StylePanel({ design, onChange }: Pick<Props, 'design' | 'onChange'>) {
    const active = currentPreset(design);
    return (
        <div className="space-y-4">
            <OptionGroup label="QR pattern" hint="The overall look of the dots and corners. You can fine-tune them later in Shape.">
                {(Object.keys(STYLE_PRESETS) as StylePreset[]).map((key) => (
                    <OptionButton
                        key={key}
                        selected={active === key}
                        onClick={() => onChange(STYLE_PRESETS[key])}
                        label={PRESET_COPY[key].label}
                        sub={PRESET_COPY[key].sub}
                    >
                        <QrThumb design={STYLE_PRESETS[key]} size={68} />
                    </OptionButton>
                ))}
            </OptionGroup>
            {active === null && <Note>You have a custom mix of dots and corners (set in Shape). Pick a pattern above to start again.</Note>}
        </div>
    );
}

function ColoursPanel({ design, onChange }: Pick<Props, 'design' | 'onChange'>) {
    const matches = (p: { fg: string; bg: string }) =>
        p.fg === design.foreground.toUpperCase() && p.bg === design.background.toUpperCase();
    const isDefault = design.foreground === DEFAULT_DESIGN.foreground && design.background === DEFAULT_DESIGN.background && design.eyeColor === null;
    return (
        <div className="space-y-6">
            <fieldset>
                <legend className="text-sm font-bold">Quick colours</legend>
                <p className="mt-1 text-xs text-mochingo-warm-oat/55">Tap a pair to try it. Dark on light always scans best.</p>
                <div role="radiogroup" aria-label="Quick colours" className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {COLOUR_PRESETS.map((p) => {
                        const selected = matches(p);
                        return (
                            <button
                                key={p.name}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                aria-label={p.name}
                                onClick={() => onChange({ foreground: p.fg, background: p.bg })}
                                className={`flex min-h-[44px] flex-col items-center gap-1.5 rounded-2xl border p-2 transition-colors ${studioFocus} ${
                                    selected ? 'border-mochingo-warm-oat bg-white/10' : 'border-white/12 bg-white/[0.04] hover:border-mochingo-warm-oat/50'
                                }`}
                            >
                                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25" style={{ background: p.bg }}>
                                    <span className="h-5 w-5 rounded-full" style={{ background: p.fg }} />
                                </span>
                                <span className="text-[11px] font-semibold leading-tight">{p.name}</span>
                            </button>
                        );
                    })}
                </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
                <HexField id="colour-fg" label="Code colour" value={design.foreground} onChange={(foreground) => onChange({ foreground })} />
                <HexField id="colour-bg" label="Background colour" value={design.background} onChange={(background) => onChange({ background })} />
            </div>

            <div className="space-y-4">
                <SwitchRow
                    label="Different colour for the corner squares"
                    hint="The three big squares in the corners can have their own colour."
                    checked={design.eyeColor !== null}
                    onChange={(on) => onChange({ eyeColor: on ? design.foreground : null })}
                />
                {design.eyeColor !== null && (
                    <HexField id="colour-eye" label="Corner colour" value={design.eyeColor} onChange={(eyeColor) => onChange({ eyeColor })} />
                )}
            </div>

            <button
                type="button"
                onClick={() => onChange({ foreground: DEFAULT_DESIGN.foreground, background: DEFAULT_DESIGN.background, eyeColor: null })}
                disabled={isDefault}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold transition-colors hover:border-mochingo-warm-oat/60 disabled:cursor-not-allowed disabled:opacity-40 ${studioFocus}`}
            >
                <RotateCcw size={14} aria-hidden /> Reset colours
            </button>
        </div>
    );
}

function LogoPanel({ design, onChange, logo, logoError, onLogoFile, onLogoRemove }: Pick<Props, 'design' | 'onChange' | 'logo' | 'logoError' | 'onLogoFile' | 'onLogoRemove'>) {
    const raised = effectiveErrorLevel(design, !!logo);
    return (
        <div className="space-y-5">
            <div>
                <p className="text-sm font-bold">Your logo</p>
                <p className="mt-1 text-xs leading-relaxed text-mochingo-warm-oat/55">
                    Optional. Your QR code stays plain unless you add a logo. PNG, JPG, WebP or SVG, up to 2 MB.
                </p>
            </div>

            {logo ? (
                <div className="flex items-center gap-4 rounded-2xl border border-white/12 bg-white/[0.04] p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo.url} alt="Your uploaded logo" className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain p-1.5" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{logo.name}</p>
                        <p className="text-xs text-mochingo-warm-oat/55">Shown in the centre of your QR</p>
                    </div>
                    <button
                        type="button"
                        onClick={onLogoRemove}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/20 px-4 text-sm font-semibold transition-colors hover:border-red-300 hover:text-red-200 ${studioFocus}`}
                    >
                        <Trash2 size={14} aria-hidden /> Remove
                    </button>
                </div>
            ) : (
                <label
                    className={`flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 bg-white/[0.03] px-4 py-6 text-center transition-colors hover:border-mochingo-warm-oat/70 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-mochingo-warm-oat`}
                >
                    <Upload size={20} aria-hidden className="text-mochingo-warm-oat/70" />
                    <span className="text-sm font-semibold">Upload a logo</span>
                    <span className="text-xs text-mochingo-warm-oat/50">Tap to choose an image</span>
                    <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="sr-only"
                        aria-label="Upload a logo"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onLogoFile(file);
                            e.target.value = '';
                        }}
                    />
                </label>
            )}
            {logoError && <p role="alert" className="text-sm font-medium text-red-300">{logoError}</p>}

            {logo && (
                <>
                    <RangeField
                        id="logo-size"
                        label="Logo size"
                        hint="A smaller logo is easier for phones to scan."
                        value={design.logoSize}
                        min={LOGO_SIZE_MIN}
                        max={LOGO_SIZE_MAX}
                        format={(v) => `${v}%`}
                        onChange={(logoSize) => onChange({ logoSize })}
                    />
                    <Note>
                        With a logo, we automatically make the code more forgiving (error correction {raised}) so it still scans.
                    </Note>
                </>
            )}
        </div>
    );
}

function FrameIcon({ kind }: { kind: FrameStyle }) {
    const common = { width: 52, height: 52, viewBox: '0 0 52 52', fill: 'none', stroke: 'currentColor', strokeWidth: 2 } as const;
    if (kind === 'none') {
        return (
            <svg {...common} aria-hidden>
                <rect x="14" y="10" width="24" height="24" rx="3" />
            </svg>
        );
    }
    if (kind === 'outline') {
        return (
            <svg {...common} aria-hidden>
                <rect x="7" y="5" width="38" height="42" rx="6" />
                <rect x="14" y="11" width="24" height="24" rx="2" strokeWidth="1.5" />
                <path d="M18 41h16" strokeLinecap="round" />
            </svg>
        );
    }
    if (kind === 'bar') {
        return (
            <svg {...common} aria-hidden>
                <rect x="7" y="5" width="38" height="42" rx="6" fill="currentColor" stroke="none" opacity="0.9" />
                <rect x="14" y="11" width="24" height="23" rx="2" fill="#0B0B0B" stroke="none" />
                <path d="M18 40h16" stroke="#0B0B0B" strokeLinecap="round" />
            </svg>
        );
    }
    return (
        <svg {...common} aria-hidden>
            <rect x="8" y="5" width="36" height="36" rx="6" />
            <rect x="14" y="11" width="24" height="24" rx="2" strokeWidth="1.5" />
            <rect x="14" y="38" width="24" height="10" rx="5" fill="currentColor" stroke="none" />
        </svg>
    );
}

const FRAME_COPY: Record<FrameStyle, { label: string; sub: string }> = {
    none: { label: 'No frame', sub: 'Just the code' },
    outline: { label: 'Outline', sub: 'Border and text' },
    bar: { label: 'Solid', sub: 'Filled frame' },
    badge: { label: 'Badge', sub: 'Label on the edge' },
};

function FramePanel({ design, onChange }: Pick<Props, 'design' | 'onChange'>) {
    const on = design.frameStyle !== 'none';
    return (
        <div className="space-y-6">
            <OptionGroup label="Frame style" hint="A frame puts a short call to action around your code, such as “Scan me”.">
                {(Object.keys(FRAME_COPY) as FrameStyle[]).map((key) => (
                    <OptionButton key={key} selected={design.frameStyle === key} onClick={() => onChange({ frameStyle: key })} label={FRAME_COPY[key].label} sub={FRAME_COPY[key].sub}>
                        <span className="text-mochingo-warm-oat/85"><FrameIcon kind={key} /></span>
                    </OptionButton>
                ))}
            </OptionGroup>

            <div className={on ? '' : 'pointer-events-none opacity-40'} aria-disabled={!on}>
                <label htmlFor="frame-text" className="text-sm font-bold">Text under your code</label>
                <p className="mt-1 text-xs text-mochingo-warm-oat/55">Keep it short. Tell people what to do.</p>
                <input
                    id="frame-text"
                    type="text"
                    value={design.frameText}
                    maxLength={FRAME_TEXT_MAX}
                    disabled={!on}
                    onChange={(e) => onChange({ frameText: e.target.value })}
                    placeholder="Scan me"
                    className={`mt-2 h-11 w-full rounded-xl border border-white/15 bg-white/[0.05] px-3 text-sm text-mochingo-warm-oat outline-none placeholder:text-mochingo-warm-oat/35 focus:border-mochingo-warm-oat/70`}
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                    {CTA_SUGGESTIONS.map((s) => (
                        <button
                            key={s}
                            type="button"
                            disabled={!on}
                            onClick={() => onChange({ frameText: s })}
                            className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${studioFocus} ${
                                design.frameText === s ? 'border-mochingo-warm-oat bg-mochingo-warm-oat text-mochingo-rich-black' : 'border-white/20 hover:border-mochingo-warm-oat/60'
                            }`}
                        >
                            {s}
                        </button>
                    ))}
                </div>

                <div className="mt-6 space-y-3">
                    <p className="text-sm font-bold">Frame colour</p>
                    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Frame colour">
                        {FRAME_COLOURS.map((c) => (
                            <button
                                key={c}
                                type="button"
                                role="radio"
                                aria-checked={design.frameColor.toUpperCase() === c}
                                aria-label={`Frame colour ${c}`}
                                disabled={!on}
                                onClick={() => onChange({ frameColor: c })}
                                className={`h-11 w-11 rounded-full border-2 transition-transform ${studioFocus} ${
                                    design.frameColor.toUpperCase() === c ? 'border-mochingo-warm-oat scale-105' : 'border-white/25'
                                }`}
                                style={{ background: c }}
                            />
                        ))}
                    </div>
                    <HexField id="frame-colour" label="Custom frame colour" value={design.frameColor} onChange={(frameColor) => onChange({ frameColor })} />
                </div>
            </div>
        </div>
    );
}

const DOT_COPY: Record<DotStyle, string> = { square: 'Square', rounded: 'Rounded', circle: 'Dots', diamond: 'Diamond', fluid: 'Fluid' };
const EYE_FRAME_COPY: Record<EyeFrameStyle, string> = { square: 'Square', rounded: 'Rounded', circle: 'Circle', leaf: 'Leaf' };
const EYE_BALL_COPY: Record<EyeBallStyle, string> = { square: 'Square', rounded: 'Rounded', circle: 'Circle', diamond: 'Diamond' };

function ShapePanel({ design, onChange }: Pick<Props, 'design' | 'onChange'>) {
    return (
        <div className="space-y-7">
            <OptionGroup label="Dot style" hint="The shape of the small dots that make up the code." className="grid-cols-3 sm:grid-cols-5">
                {(Object.keys(DOT_COPY) as DotStyle[]).map((key) => (
                    <OptionButton key={key} selected={design.dotStyle === key} onClick={() => onChange({ dotStyle: key })} label={DOT_COPY[key]}>
                        <QrThumb design={{ dotStyle: key, eyeFrame: design.eyeFrame, eyeBall: design.eyeBall }} size={56} />
                    </OptionButton>
                ))}
            </OptionGroup>
            <OptionGroup label="Corner frame" hint="The outline of the three big squares in the corners." className="grid-cols-2 sm:grid-cols-4">
                {(Object.keys(EYE_FRAME_COPY) as EyeFrameStyle[]).map((key) => (
                    <OptionButton key={key} selected={design.eyeFrame === key} onClick={() => onChange({ eyeFrame: key })} label={EYE_FRAME_COPY[key]}>
                        <QrThumb design={{ dotStyle: design.dotStyle, eyeFrame: key, eyeBall: design.eyeBall }} size={56} />
                    </OptionButton>
                ))}
            </OptionGroup>
            <OptionGroup label="Corner centre" hint="The solid block in the middle of each corner square." className="grid-cols-2 sm:grid-cols-4">
                {(Object.keys(EYE_BALL_COPY) as EyeBallStyle[]).map((key) => (
                    <OptionButton key={key} selected={design.eyeBall === key} onClick={() => onChange({ eyeBall: key })} label={EYE_BALL_COPY[key]}>
                        <QrThumb design={{ dotStyle: design.dotStyle, eyeFrame: design.eyeFrame, eyeBall: key }} size={56} />
                    </OptionButton>
                ))}
            </OptionGroup>
        </div>
    );
}

const RADIUS_COPY: { value: QrDesign['cardRadius']; label: string }[] = [
    { value: 0, label: 'Square' },
    { value: 1, label: 'Soft' },
    { value: 2, label: 'Round' },
    { value: 3, label: 'Extra round' },
];

function EffectsPanel({ design, onChange }: Pick<Props, 'design' | 'onChange'>) {
    const fluid = design.dotStyle === 'fluid';
    return (
        <div className="space-y-7">
            <Note>These effects change how your QR looks, not how it scans. Dot size is the one setting to test with your phone.</Note>
            <RangeField
                id="dot-size"
                label="Dot size"
                hint={fluid ? 'Fluid dots join together, so their size is fixed.' : 'Smaller dots leave more space between them. Keep them large for easy scanning.'}
                value={Math.round(design.dotScale * 100)}
                min={Math.round(DOT_SCALE_MIN * 100)}
                max={100}
                step={2}
                disabled={fluid}
                format={(v) => `${v}%`}
                onChange={(v) => onChange({ dotScale: v / 100 })}
            />
            <OptionGroup label="Rounded corners" hint="Round the outer corners of the QR card." className="grid-cols-2 sm:grid-cols-4">
                {RADIUS_COPY.map((r) => (
                    <OptionButton key={r.value} selected={design.cardRadius === r.value} onClick={() => onChange({ cardRadius: r.value })} label={r.label}>
                        <span aria-hidden className="block h-9 w-9 border-2 border-mochingo-warm-oat/80 bg-white/10" style={{ borderRadius: [0, 6, 12, 18][r.value] }} />
                    </OptionButton>
                ))}
            </OptionGroup>
            <SwitchRow label="Outline" hint="A thin line around the code in the code colour." checked={design.outline} onChange={(outline) => onChange({ outline })} />
            <SwitchRow label="Soft shadow" hint="A light shadow under the card. Looks best on a plain page." checked={design.shadow} onChange={(shadow) => onChange({ shadow })} />
        </div>
    );
}

const EC_COPY: Record<QrErrorLevel, { label: string; hint: string }> = {
    L: { label: 'Low', hint: 'Cleanest, least forgiving' },
    M: { label: 'Medium', hint: 'Recommended' },
    Q: { label: 'High', hint: 'Handles wear and tear' },
    H: { label: 'Highest', hint: 'Best with a logo' },
};

function AdvancedPanel({ design, onChange, logo }: Pick<Props, 'design' | 'onChange' | 'logo'>) {
    const effective = effectiveErrorLevel(design, !!logo);
    return (
        <>
            <RangeField
                id="adv-size"
                label="Image size"
                hint="How big the downloaded picture is. Bigger is sharper when printed."
                value={design.size}
                min={SIZE_MIN}
                max={SIZE_MAX}
                step={64}
                format={(v) => `${v} px`}
                onChange={(size) => onChange({ size })}
            />
            <RangeField
                id="adv-margin"
                label="Blank border"
                hint="Empty space around the code. Scanners need some, so we keep a minimum."
                value={design.margin}
                min={MARGIN_MIN}
                max={MARGIN_MAX}
                format={(v) => `${v} squares`}
                onChange={(margin) => onChange({ margin })}
            />
            <OptionGroup label="Error correction" hint="How much damage a code can survive and still scan. Higher levels make a denser pattern." className="grid-cols-2 sm:grid-cols-4">
                {(Object.keys(EC_COPY) as QrErrorLevel[]).map((key) => (
                    <OptionButton key={key} selected={design.errorLevel === key} onClick={() => onChange({ errorLevel: key })} label={`${key} · ${EC_COPY[key].label}`} sub={EC_COPY[key].hint} />
                ))}
            </OptionGroup>
            {effective !== design.errorLevel && (
                <Note>Raised to {effective} automatically because you added a logo.</Note>
            )}
        </>
    );
}

// ─── The studio ──────────────────────────────────────────────────────────────

export default function DesignStudio(props: Props & { miniBarVisible?: boolean }) {
    const { design, onChange, onResetAll, logo, generated, miniBarVisible = false } = props;
    const [tab, setTab] = useState<SectionId>('style');

    const body = (id: SectionId) => {
        switch (id) {
            case 'style': return <StylePanel design={design} onChange={onChange} />;
            case 'colours': return <ColoursPanel design={design} onChange={onChange} />;
            case 'logo': return <LogoPanel design={design} onChange={onChange} logo={logo} logoError={props.logoError} onLogoFile={props.onLogoFile} onLogoRemove={props.onLogoRemove} />;
            case 'frame': return <FramePanel design={design} onChange={onChange} />;
            case 'shape': return <ShapePanel design={design} onChange={onChange} />;
            case 'effects': return <EffectsPanel design={design} onChange={onChange} />;
        }
    };

    // On phones the tab row sticks under the site header (and under the live preview bar when it is showing),
    // so people can switch category without scrolling back up.
    const stickyTop = miniBarVisible
        ? 'top-[calc(4rem+76px)] md:top-[calc(5rem+76px)]'
        : 'top-16 md:top-20';

    return (
        <section id="step-design" aria-labelledby="studio-title" className="scroll-mt-40 rounded-[28px] border border-white/10 bg-mochingo-rich-black p-4 text-mochingo-warm-oat sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mochingo-warm-oat text-sm font-black text-mochingo-rich-black" aria-hidden>2</span>
                    <div className="min-w-0">
                        <h2 id="studio-title" className="text-lg font-black leading-tight tracking-tight">Customise your design</h2>
                        <p className="hidden text-xs text-mochingo-warm-oat/55 sm:block">Make it look like your brand. Changes show instantly in the preview.</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onResetAll}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-mochingo-warm-oat/70 transition-colors hover:bg-white/10 hover:text-mochingo-warm-oat ${studioFocus}`}
                >
                    <RotateCcw size={14} aria-hidden /> Reset
                </button>
            </div>

            {!generated && (
                <div className="mb-5">
                    <Note>Add your link above and press “Generate QR”. Your changes then appear live in the preview.</Note>
                </div>
            )}

            {/* Category tabs: swipeable row on phones (sticky), six equal columns on desktop. */}
            <div className={`sticky ${stickyTop} z-20 -mx-4 mb-5 bg-mochingo-rich-black px-4 py-2 sm:-mx-6 sm:px-6 lg:static lg:z-auto lg:mx-0 lg:mb-6 lg:bg-transparent lg:px-0 lg:py-0`}>
                <div
                    role="tablist"
                    aria-label="Design categories"
                    className="flex snap-x gap-1.5 overflow-x-auto rounded-2xl bg-white/[0.06] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-6 lg:overflow-visible"
                >
                    {SECTIONS.map((s) => (
                        <button
                            key={s.id}
                            id={`studio-tab-${s.id}`}
                            role="tab"
                            aria-selected={tab === s.id}
                            aria-controls={`studio-panel-${s.id}`}
                            onClick={(e) => {
                                setTab(s.id);
                                // Keep the chosen tab in view in the swipeable row.
                                e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
                            }}
                            className={`flex min-h-[52px] shrink-0 snap-center items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors lg:min-h-[60px] lg:flex-col lg:gap-1 lg:px-1 lg:text-xs ${studioFocus} ${
                                tab === s.id ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'text-mochingo-warm-oat/70 hover:bg-white/10 hover:text-mochingo-warm-oat'
                            }`}
                        >
                            {s.icon}
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            <p className="mb-5 text-xs leading-relaxed text-mochingo-warm-oat/55 lg:hidden">{SECTIONS.find((s) => s.id === tab)?.blurb}</p>

            <div id={`studio-panel-${tab}`} role="tabpanel" aria-labelledby={`studio-tab-${tab}`} className="mb-6 lg:min-h-[480px]">
                {body(tab)}
            </div>

            <Collapsible id="studio-advanced" title="Advanced options" subtitle="Image size, blank border and error correction" icon={<SlidersHorizontal size={18} />}>
                <AdvancedPanel design={design} onChange={onChange} logo={logo} />
            </Collapsible>
        </section>
    );
}
