'use client';

import { Check } from 'lucide-react';

const PALETTE = ['#5B2FD0', '#1F8F7A', '#1D2B6B', '#F2683C', '#111111', '#7C4DDB'];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Accent colour for the Classic template: a few presets plus any #RRGGBB colour. An empty value means "default". */
export default function ClassicColourPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
    return (
        <div>
            <div className="flex flex-wrap items-center gap-2.5">
                {PALETTE.map((c) => (
                    <button
                        key={c}
                        type="button"
                        aria-label={`Use colour ${c}`}
                        onClick={() => onChange(c)}
                        className="w-9 h-9 rounded-full border border-black/10 flex items-center justify-center"
                        style={{ backgroundColor: c }}
                    >
                        {value.toLowerCase() === c.toLowerCase() && <Check size={16} className="text-white" />}
                    </button>
                ))}
                <input
                    type="text"
                    inputMode="text"
                    maxLength={7}
                    placeholder="#RRGGBB"
                    value={value}
                    onChange={(e) => onChange(e.target.value.trim())}
                    className="h-9 w-28 px-3 rounded-lg bg-[#FAF6F0] border border-[#E8E1D8] text-[13px] font-mono"
                />
                {value && (
                    <button type="button" onClick={() => onChange('')} className="text-[12px] font-semibold underline text-[#7A746E]">
                        Use default
                    </button>
                )}
            </div>
            {value && !HEX.test(value) && <p className="text-[12px] text-red-600 mt-1.5">Use a colour like #5B2FD0.</p>}
        </div>
    );
}
export const isValidAccent = (v: string) => v === '' || HEX.test(v);
