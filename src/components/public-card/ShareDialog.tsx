'use client';

import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { IconWhatsApp } from '@/components/BrandIcons';

export default function ShareDialog({ onClose }: { onClose: () => void }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />
            <div role="dialog" aria-modal="true" aria-label="Share digital profile" className="relative w-full max-w-sm bg-[#FCFAF7] border border-[#E0D7CC] rounded-[32px] p-6 shadow-2xl">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="font-extrabold text-[17px] text-[#111111]">Share Digital Profile</h3>
                    <button onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center text-[#7A746E] hover:text-[#111111]"><X size={16} /></button>
                </div>
                <div className="space-y-3">
                    <button onClick={copy} className="w-full h-13 rounded-2xl bg-white border border-[#E8E1D8] px-4 flex items-center justify-between font-semibold text-[13.5px] hover:border-[#111111] transition-colors">
                        <span className="flex items-center gap-3"><Copy size={18} className="text-[#7A746E]" />Copy Profile Link</span>
                        {copied ? <span className="text-emerald-600 font-bold text-xs flex items-center gap-1"><Check size={14} />Copied!</span> : <span className="text-xs text-[#8E877F]">Tap to copy</span>}
                    </button>
                    <a href={`https://wa.me/?text=${encodeURIComponent(`Here is my Mochingo Digital Profile: ${typeof window === 'undefined' ? '' : window.location.href}`)}`} target="_blank" rel="noopener noreferrer" className="w-full h-13 rounded-2xl bg-[#25D366] text-white px-4 flex items-center gap-3 font-semibold text-[13.5px] shadow-sm">
                        <IconWhatsApp size={20} className="fill-current" /><span>Share on WhatsApp</span>
                    </a>
                </div>
            </div>
        </div>
    );
}
