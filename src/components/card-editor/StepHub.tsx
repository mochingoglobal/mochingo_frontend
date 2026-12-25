'use client';

import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';

export interface Step { key: string; icon: LucideIcon; title: string; summary: string; attention?: boolean }

/** The card editor's home: one big, plain-language row per thing the customer can change. Tap a row to open it. */
export default function StepHub({ steps, onOpen }: { steps: Step[]; onOpen: (key: string) => void }) {
    return (
        <div>
            <p className="text-[14px] text-[#6B6560] mb-3">What would you like to change? Your changes only go live when you press <strong>Save changes</strong>.</p>
            <ul className="space-y-2.5">
                {steps.map((s) => (
                    <li key={s.key}>
                        <button type="button" onClick={() => onOpen(s.key)} className="w-full min-h-[72px] bg-white rounded-2xl border border-[#E5E0F2] px-4 py-3 flex items-center gap-4 text-left cursor-pointer active:bg-[#F7F4FF] hover:border-[#B9A8EC]">
                            <span className="w-12 h-12 rounded-full bg-[#F1ECFF] text-[#4B22B5] flex items-center justify-center shrink-0"><s.icon size={22} /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[16.5px] font-extrabold text-[#111111]">{s.title}</span>
                                <span className={`block text-[13.5px] truncate ${s.attention ? 'text-amber-700 font-semibold' : 'text-[#6B6560]'}`}>{s.summary}</span>
                            </span>
                            <ChevronRight size={20} className="text-[#8E877F] shrink-0" />
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
