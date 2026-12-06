'use client';

/** "Where should they open?" for creating many QR codes: decide later, one link with changing parameters, or a list. */
import { Plus, Trash2 } from 'lucide-react';
import {
    MAX_PARAMS, newParam, parseLines,
    type BulkLinkState, type LinkMode, type ParamRow, type ResolvedLinks,
} from '@/lib/smartQrBulk';
import { FieldError, btnLine, field, fieldInvalid } from './ui';

const area =
    'w-full rounded-2xl border-[1.5px] border-mochingo-rich-black/25 bg-white px-4 py-3 text-sm leading-relaxed text-mochingo-rich-black outline-none transition-colors placeholder:text-mochingo-rich-black/35 focus:border-mochingo-rich-black';

const MODES: { mode: LinkMode; title: string; text: string }[] = [
    { mode: 'later', title: 'Decide later', text: 'Make the QR codes now and set each link afterwards.' },
    { mode: 'params', title: 'One link, a changing part', text: 'The same link for all, with a part that changes for each QR, like ?table=1, ?table=2.' },
    { mode: 'list', title: 'A different link for each', text: 'Paste your list of links, one per line. They go to the QR codes in order.' },
];

export default function BulkLinks({ state, onChange, resolved, count, room, onUseCount }: {
    state: BulkLinkState;
    onChange: (next: BulkLinkState) => void;
    resolved: ResolvedLinks | null;
    /** The number of QR codes being created (0 while that box is not valid). */
    count: number;
    room: number;
    onUseCount: (n: number) => void;
}) {
    const errors = resolved?.errors;
    const setParam = (id: string, patch: Partial<ParamRow>) =>
        onChange({ ...state, params: state.params.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

    return (
        <fieldset className="space-y-4">
            <legend className="text-sm font-bold">Where should they open?</legend>
            <div className="grid gap-2">
                {MODES.map(({ mode, title, text }) => (
                    <label key={mode} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 ${state.mode === mode ? 'border-mochingo-rich-black bg-white' : 'border-mochingo-rich-black/20'}`}>
                        <input type="radio" name="link-mode" className="mt-0.5 h-5 w-5 shrink-0 accent-black" checked={state.mode === mode} onChange={() => onChange({ ...state, mode })} />
                        <span className="min-w-0">
                            <span className="block text-sm font-bold">{title}</span>
                            <span className="block text-xs leading-relaxed text-mochingo-rich-black/60">{text}</span>
                        </span>
                    </label>
                ))}
            </div>

            {state.mode === 'params' && (
                <div className="space-y-4">
                    <div>
                        <label htmlFor="bulk-base" className="block text-sm font-semibold">Link for all the QR codes</label>
                        <input
                            id="bulk-base" inputMode="url" autoCapitalize="off" spellCheck={false}
                            aria-invalid={!!errors?.base} aria-describedby={errors?.base ? 'bulk-base-error' : undefined}
                            className={`${field} mt-1.5 ${errors?.base ? fieldInvalid : ''}`}
                            value={state.base} onChange={(e) => onChange({ ...state, base: e.target.value })}
                            placeholder="https://your-site.com/menu"
                        />
                        <FieldError id="bulk-base-error">{errors?.base}</FieldError>
                    </div>

                    <div>
                        <p className="text-sm font-semibold">What changes for each QR code</p>
                        <p className="mt-0.5 text-xs text-mochingo-rich-black/60">Added to the link as ?name=value. Add more than one if you need.</p>
                        <ul className="mt-2 space-y-3">
                            {state.params.map((p, index) => {
                                const error = errors?.params[p.id];
                                return (
                                    <li key={p.id} className="space-y-3 rounded-2xl border border-mochingo-rich-black/15 bg-white/50 p-3.5">
                                        <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                                            <label className="block text-xs font-bold">
                                                Name
                                                <input
                                                    aria-label={`Parameter ${index + 1} name`} autoCapitalize="off" spellCheck={false}
                                                    className={`${field} mt-1 !h-11 ${error && !p.name.trim() ? fieldInvalid : ''}`}
                                                    value={p.name} onChange={(e) => setParam(p.id, { name: e.target.value })} placeholder="table"
                                                />
                                            </label>
                                            <label className="block text-xs font-bold">
                                                Values
                                                <select
                                                    aria-label={`Parameter ${index + 1} values`}
                                                    className={`${field} mt-1 !h-11`} value={p.kind}
                                                    onChange={(e) => setParam(p.id, { kind: e.target.value as ParamRow['kind'] })}
                                                >
                                                    <option value="count">Count up</option>
                                                    <option value="list">My own list</option>
                                                </select>
                                            </label>
                                        </div>
                                        {p.kind === 'count' ? (
                                            <div className="grid grid-cols-2 gap-3">
                                                <label className="block text-xs font-bold">
                                                    Start at
                                                    <input type="number" inputMode="numeric" className={`${field} mt-1 !h-11`} value={p.start} onChange={(e) => setParam(p.id, { start: e.target.value })} />
                                                </label>
                                                <label className="block text-xs font-bold">
                                                    Go up by
                                                    <input type="number" inputMode="numeric" className={`${field} mt-1 !h-11`} value={p.step} onChange={(e) => setParam(p.id, { step: e.target.value })} />
                                                </label>
                                            </div>
                                        ) : (
                                            <label className="block text-xs font-bold">
                                                One value per line, in order
                                                <textarea rows={4} spellCheck={false} className={`${area} mt-1 font-mono ${error ? fieldInvalid : ''}`} value={p.list} onChange={(e) => setParam(p.id, { list: e.target.value })} placeholder={'north\nsouth\neast\nwest'} />
                                            </label>
                                        )}
                                        <FieldError id={`param-error-${p.id}`}>{error}</FieldError>
                                        {!error && resolved?.notes.params[p.id] && <p className="text-xs font-semibold text-mochingo-rich-black/80" aria-live="polite">{resolved.notes.params[p.id]}</p>}
                                        {state.params.length > 1 && (
                                            <button type="button" className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-mochingo-rich-black/70 underline underline-offset-4" onClick={() => onChange({ ...state, params: state.params.filter((x) => x.id !== p.id) })}>
                                                <Trash2 size={13} aria-hidden /> Remove this parameter
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                        {state.params.length < MAX_PARAMS && (
                            <button type="button" className={`mt-3 ${btnLine}`} onClick={() => onChange({ ...state, params: [...state.params, newParam()] })}>
                                <Plus size={15} aria-hidden /> Add another parameter
                            </button>
                        )}
                    </div>
                </div>
            )}

            {state.mode === 'list' && (() => {
                const lines = parseLines(state.list);
                const pasted = lines.length;
                const needFix = count > 0 && pasted >= 1 && pasted !== count;
                return (
                    <div>
                        <label htmlFor="bulk-list" className="block text-sm font-semibold">Your links, one on each line</label>
                        <p id="bulk-list-help" className="mt-0.5 text-xs leading-relaxed text-mochingo-rich-black/60">
                            {count > 0 ? `You are creating ${count} QR code${count === 1 ? '' : 's'}, so paste ${count} link${count === 1 ? '' : 's'}. The first link goes to the first QR, the second to the second, and so on.` : 'The first link goes to the first QR, the second to the second, and so on.'}
                        </p>
                        <textarea
                            id="bulk-list" rows={7} spellCheck={false} autoCapitalize="off"
                            aria-invalid={!!errors?.list} aria-describedby="bulk-list-help"
                            className={`${area} mt-2 font-mono ${errors?.list ? fieldInvalid : ''}`}
                            value={state.list} onChange={(e) => onChange({ ...state, list: e.target.value })}
                            placeholder={'https://your-site.com/menu?table=1\nhttps://your-site.com/menu?table=2\nhttps://your-site.com/menu?table=3'}
                        />
                        <FieldError id="bulk-list-error">{errors?.list}</FieldError>
                        {!errors?.list && resolved?.notes.list && <p className="mt-2 text-sm font-semibold text-mochingo-rich-black/80" aria-live="polite">{resolved.notes.list}</p>}

                        {needFix && (
                            <div className="mt-3 rounded-2xl border border-mochingo-rich-black/20 bg-white/60 p-3.5">
                                <p className="text-sm font-bold">{pasted === 1 ? 'You pasted one link. What should happen with it?' : 'The numbers do not match. What would you like to do?'}</p>
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                    {pasted === 1 && (
                                        <button type="button" className={btnLine} onClick={() => onChange({ ...state, list: Array.from({ length: count }, () => lines[0]).join('\n') })}>
                                            Use this same link for all {count}
                                        </button>
                                    )}
                                    {pasted === 1 && (
                                        <button type="button" className={btnLine} onClick={() => onChange({ ...state, mode: 'params', base: lines[0] })}>
                                            Make {count} links from it (add a changing part)
                                        </button>
                                    )}
                                    {pasted <= room && (
                                        <button type="button" className={btnLine} onClick={() => onUseCount(pasted)}>
                                            Create only {pasted} QR code{pasted === 1 ? '' : 's'}
                                        </button>
                                    )}
                                    {pasted > count && (
                                        <button type="button" className={btnLine} onClick={() => onChange({ ...state, list: lines.slice(0, count).join('\n') })}>
                                            Keep only the first {count} links
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })()}
        </fieldset>
    );
}
