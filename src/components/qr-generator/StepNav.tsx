'use client';

import { Check } from 'lucide-react';

export type StepId = 'link' | 'design' | 'download';

const STEPS: { id: StepId; n: number; title: string; sub: string; target: string }[] = [
    { id: 'link', n: 1, title: 'Link', sub: 'Add your destination', target: 'step-link' },
    { id: 'design', n: 2, title: 'Design', sub: 'Customise the look', target: 'step-design' },
    { id: 'download', n: 3, title: 'Download', sub: 'Get your QR code', target: 'step-download' },
];

type State = 'done' | 'current' | 'todo';

/** Progress through Link → Design → Download. Each step scrolls to its section. */
export default function StepNav({ current }: { current: 1 | 2 | 3 }) {
    const go = (target: string) => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const stateOf = (n: number): State => (n < current ? 'done' : n === current ? 'current' : 'todo');

    return (
        <nav aria-label="Steps">
            {/* Desktop: vertical list */}
            <ol className="hidden gap-2 xl:flex xl:flex-col">
                {STEPS.map((s) => {
                    const st = stateOf(s.n);
                    return (
                        <li key={s.id}>
                            <button
                                type="button"
                                onClick={() => go(s.target)}
                                aria-current={st === 'current' ? 'step' : undefined}
                                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black ${
                                    st === 'current'
                                        ? 'border-mochingo-rich-black bg-mochingo-rich-black text-mochingo-warm-oat'
                                        : 'border-mochingo-rich-black/15 hover:border-mochingo-rich-black'
                                }`}
                            >
                                <span
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                                        st === 'current' ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : st === 'done' ? 'bg-mochingo-rich-black text-mochingo-warm-oat' : 'border border-mochingo-rich-black/25'
                                    }`}
                                >
                                    {st === 'done' ? <Check size={16} aria-hidden /> : s.n}
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-sm font-bold">{s.title}</span>
                                    <span className={`block text-xs ${st === 'current' ? 'text-mochingo-warm-oat/65' : 'text-mochingo-rich-black/55'}`}>{s.sub}</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>

            {/* Phones and tablets: compact horizontal stepper */}
            <ol className="flex items-center xl:hidden">
                {STEPS.map((s, i) => {
                    const st = stateOf(s.n);
                    return (
                        <li key={s.id} className="flex flex-1 items-center last:flex-none">
                            <button
                                type="button"
                                onClick={() => go(s.target)}
                                aria-current={st === 'current' ? 'step' : undefined}
                                className="flex min-h-[44px] items-center gap-2 rounded-full pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mochingo-rich-black"
                            >
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                                        st === 'todo' ? 'border border-mochingo-rich-black/30 text-mochingo-rich-black/60' : 'bg-mochingo-rich-black text-mochingo-warm-oat'
                                    }`}
                                >
                                    {st === 'done' ? <Check size={15} aria-hidden /> : s.n}
                                </span>
                                <span className={`text-sm ${st === 'current' ? 'font-bold' : 'font-medium text-mochingo-rich-black/60'}`}>{s.title}</span>
                            </button>
                            {i < STEPS.length - 1 && <span aria-hidden className="mx-1 h-px flex-1 bg-mochingo-rich-black/20" />}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
