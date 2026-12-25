import type { ReactNode } from 'react';

export const inputClass = 'w-full h-12 px-3.5 rounded-xl border border-[#DDD6CC] bg-white text-[15px] text-[#111111] placeholder:text-[#A39B91] focus:outline-none focus:ring-2 focus:ring-[#5B2FD0]/30 focus:border-[#5B2FD0]';

/** A labelled form field with an optional hint and error. */
export default function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string | null; children: ReactNode; htmlFor?: string }) {
    return (
        <div>
            <label htmlFor={htmlFor} className="block text-[13px] font-bold text-[#3A352F] mb-1.5">{label}</label>
            {children}
            {hint && !error && <p className="text-[12px] text-[#6B6560] mt-1">{hint}</p>}
            {error && <p role="alert" className="text-[12px] text-red-600 mt-1">{error}</p>}
        </div>
    );
}

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
    return (
        <section className="relative bg-white rounded-2xl border border-[#E5E0F2] p-4 sm:p-5">
            <h2 className="text-[17px] font-extrabold text-[#111111]">{title}</h2>
            {description && <p className="text-[13px] text-[#6B6560] mt-0.5 mb-3">{description}</p>}
            <div className={`space-y-4 ${description ? '' : 'mt-3'}`}>{children}</div>
        </section>
    );
}

/** An on/off switch with its label, used for "Show on page", "Feature first" and similar. */
export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span><span className="block text-[14.5px] font-bold text-[#111111]">{label}</span>{hint && <span className="block text-[12px] text-[#6B6560]">{hint}</span>}</span>
            <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative w-12 h-7 rounded-full shrink-0 transition-colors cursor-pointer ${checked ? 'bg-[#5B2FD0]' : 'bg-[#D5D0DE]'}`}>
                <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
            </button>
        </div>
    );
}
