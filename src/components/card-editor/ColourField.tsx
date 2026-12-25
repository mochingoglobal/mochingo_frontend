'use client';

import { Check, RotateCcw } from 'lucide-react';
import { isHex } from '@/lib/colour';

/** One colour: quick presets, a free colour picker and a hex box. `value` is what is in use; `isCustom` shows Reset. */
export default function ColourField({ label, value, presets, isCustom, onChange, onReset }: { label: string; value: string; presets: string[]; isCustom: boolean; onChange: (hex: string) => void; onReset: () => void }) {
    const valid = isHex(value);
    return (
        <div>
            <div className="flex items-center justify-between mb-2.5">
                <span className="text-[14px] font-bold text-[#111111]">{label}</span>
                {isCustom && <button type="button" onClick={onReset} className="text-[12px] font-semibold text-[#6B6560] hover:text-[#111111] flex items-center gap-1 cursor-pointer"><RotateCcw size={12} />Reset</button>}
            </div>
            <div className="flex flex-wrap items-center gap-2.5" role="radiogroup" aria-label={`${label} presets`}>
                {presets.map((c) => {
                    const selected = value.toLowerCase() === c.toLowerCase();
                    return (
                        <button key={c} type="button" role="radio" aria-checked={selected} aria-label={`${label} ${c}`} onClick={() => onChange(c)} className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer border ${selected ? 'ring-2 ring-offset-2 ring-[#5B2FD0] border-white' : 'border-black/10'}`} style={{ backgroundColor: c }}>
                            {selected && <Check size={16} className={isHex(c) && parseInt(c.slice(1), 16) > 0x888888 ? 'text-black' : 'text-white'} />}
                        </button>
                    );
                })}
                <label className="w-10 h-10 rounded-full cursor-pointer border border-black/10 overflow-hidden relative" style={{ background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)' }} title="Choose any colour">
                    <input type="color" value={valid ? value : '#000000'} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 opacity-0 cursor-pointer" aria-label={`Pick a custom ${label.toLowerCase()}`} />
                </label>
            </div>
            <div className="flex items-center gap-3 mt-3 h-11 px-3 rounded-xl border border-[#DDD6CC] bg-white">
                <span className="w-5 h-5 rounded" style={{ backgroundColor: valid ? value : 'transparent', border: '1px solid rgba(0,0,0,.15)' }} />
                <span className="text-[13px] text-[#6B6560]">Custom colour</span>
                <input value={value} onChange={(e) => onChange(e.target.value.trim().toUpperCase())} maxLength={7} aria-label={`${label} hex value`} aria-invalid={!valid} className="ml-auto w-24 text-right font-mono text-[13px] bg-transparent outline-none" />
            </div>
            {!valid && <p className="text-[12px] text-red-600 mt-1.5">Use a colour like #5B2FD0.</p>}
        </div>
    );
}
