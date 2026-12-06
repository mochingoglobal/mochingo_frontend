/**
 * Smart QR: working out the link for every QR when many are created at once.
 * Three ways: decide later, one base link with parameters that change per QR, or a pasted list (one link each).
 * Pure functions (no React, no network), so the rules are easy to check. The server validates every link again.
 */

export type LinkMode = 'later' | 'params' | 'list';

/** One query parameter whose value differs for every QR. */
export interface ParamRow {
    id: string;
    name: string;
    /** count: start, start+step, … | list: one pasted value per QR. */
    kind: 'count' | 'list';
    start: string;
    step: string;
    list: string;
}

export interface BulkLinkState {
    mode: LinkMode;
    base: string;
    params: ParamRow[];
    list: string;
}

export const newParam = (): ParamRow => ({
    id: Math.random().toString(36).slice(2, 10),
    name: '',
    kind: 'count',
    start: '1',
    step: '1',
    list: '',
});

export const initialBulkLinks = (): BulkLinkState => ({ mode: 'later', base: '', params: [newParam()], list: '' });

export const MAX_PARAMS = 5;

/** One entry per non-empty line. */
export const parseLines = (text: string): string[] =>
    text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

/** Same rules the server applies to every link. Returns a message, or null when the link is fine. */
export const checkLink = (value: string): string | null => {
    const raw = value.trim();
    if (!raw) return 'Enter the link.';
    if (raw.length > 2000) return 'That link is too long.';
    if (/\s/.test(raw)) return 'Links cannot contain spaces.';
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[^/:]+:\d+(\/|$)/.test(raw);
    let url: URL;
    try {
        url = new URL(hasScheme ? raw : `https://${raw}`);
    } catch {
        return 'That does not look like a valid link.';
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'Only http and https links are supported.';
    if (url.username || url.password) return 'Links with a username or password are not allowed.';
    // Judge the host as typed: "https://1111" is read by browsers as the address 0.0.4.87, which is not what anyone meant.
    const typedHost = (hasScheme ? raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '') : raw).split(/[/?#]/)[0].replace(/^.*@/, '').replace(/:\d+$/, '');
    if (!typedHost.includes('.') && typedHost.toLowerCase() !== 'localhost' && !typedHost.startsWith('[')) return 'That does not look like a valid link.';
    return null;
};

/** Adds name=value pairs to a link, keeping any existing query and #fragment. Names and values are URL-encoded. */
export const addParams = (base: string, pairs: [string, string][]): string => {
    const hash = base.indexOf('#');
    const main = hash >= 0 ? base.slice(0, hash) : base;
    const fragment = hash >= 0 ? base.slice(hash) : '';
    const joiner = !main.includes('?') ? '?' : main.endsWith('?') || main.endsWith('&') ? '' : '&';
    return main + joiner + pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') + fragment;
};

export interface ResolvedLinks {
    /** One link per QR, or null when links are decided later (or are not complete yet). */
    links: string[] | null;
    /** Red messages: something is wrong. Shown after Create is pressed, or at once when a pasted link is invalid. */
    errors: { base?: string; list?: string; params: Record<string, string> };
    /** Calm progress notes while the person is still filling things in, e.g. "12 of 64 links added so far". */
    notes: { list?: string; params: Record<string, string> };
    hasErrors: boolean;
    /** Everything is complete: there is a link for every QR, or links are decided later. */
    ready: boolean;
    /** For the list mode: how many links were pasted. */
    pasted: number;
}

const wholeNumber = (text: string, min: number, max: number) => {
    const n = text.trim() === '' ? NaN : Number(text);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Having too few or too many links/values is a normal step while pasting, so it is first a calm note; after
 * Create is pressed it becomes a plain red message that says what is needed.
 */
const mismatch = (what: 'link' | 'value', have: number, need: number, strict: boolean): string => {
    if (strict) return `You are creating ${plural(need, 'QR code')}, so you need ${plural(need, what)}, one on each line. You have ${have}.`;
    return have < need
        ? `${have} of ${plural(need, what)} added so far. ${need - have} more to go.`
        : `You added ${plural(have, what)} but are creating only ${plural(need, 'QR code')}.`;
};

/**
 * Builds the links for `count` QR codes. `startNumber` is the first QR's number (it also replaces {n} in the
 * base link). When `strict` is false (nothing submitted yet), empty or unfinished fields are only noted, not
 * reported as errors.
 */
export const resolveBulkLinks = (state: BulkLinkState, count: number, startNumber: number, strict: boolean): ResolvedLinks => {
    const errors: ResolvedLinks['errors'] = { params: {} };
    const notes: ResolvedLinks['notes'] = { params: {} };
    let links: string[] | null = null;
    let pasted = 0;

    if (state.mode === 'list') {
        const lines = parseLines(state.list);
        pasted = lines.length;
        if (lines.length === 0) {
            if (strict) errors.list = `You are creating ${plural(count, 'QR code')}, so paste ${plural(count, 'link')}, one on each line.`;
        } else if (lines.length !== count) {
            const message = mismatch('link', lines.length, count, strict);
            if (strict) errors.list = message;
            else notes.list = message;
        } else {
            const bad = lines.findIndex((line) => checkLink(line) !== null);
            if (bad >= 0) errors.list = `Link ${bad + 1} is not valid: ${checkLink(lines[bad])} (${lines[bad].length > 60 ? lines[bad].slice(0, 60) + '…' : lines[bad]})`;
            else links = lines;
        }
    }

    if (state.mode === 'params') {
        const base = state.base.trim();
        if (!base && strict) errors.base = 'Enter the link they should open, for example https://your-site.com/menu.';
        const seen = new Set<string>();
        const columns: string[][] = [];
        for (const p of state.params) {
            const name = p.name.trim();
            if (!name) {
                if (strict) errors.params[p.id] = 'Enter the parameter name, for example table.';
                continue;
            }
            if (seen.has(name)) {
                errors.params[p.id] = `Two parameters are both called “${name}”.`;
                continue;
            }
            seen.add(name);
            if (p.kind === 'count') {
                const first = wholeNumber(p.start, 0, 1_000_000_000);
                const step = wholeNumber(p.step, 1, 1_000_000);
                if (first === null) errors.params[p.id] = 'The starting number must be a whole number, 0 or more.';
                else if (step === null) errors.params[p.id] = 'The step must be a whole number, 1 or more.';
                else columns.push(Array.from({ length: count }, (_, i) => String(first + i * step)));
            } else {
                const values = parseLines(p.list);
                if (values.length === 0) {
                    if (strict) errors.params[p.id] = `You are creating ${plural(count, 'QR code')}, so paste ${plural(count, 'value')}, one on each line.`;
                } else if (values.length !== count) {
                    const message = mismatch('value', values.length, count, strict);
                    if (strict) errors.params[p.id] = message;
                    else notes.params[p.id] = message;
                } else columns.push(values);
            }
        }
        const complete = base !== '' && state.params.length > 0 && columns.length === state.params.length
            && Object.keys(errors.params).length === 0 && Object.keys(notes.params).length === 0;
        if (complete) {
            const built = Array.from({ length: count }, (_, i) =>
                addParams(
                    base.split('{n}').join(String(startNumber + i)),
                    state.params.map((p, c) => [p.name.trim(), columns[c][i]] as [string, string])
                )
            );
            const problem = checkLink(built[0]);
            if (problem) errors.base = problem;
            else links = built;
        }
    }

    const hasErrors = !!errors.base || !!errors.list || Object.keys(errors.params).length > 0;
    const ready = !hasErrors && (state.mode === 'later' || links !== null);
    return { links: hasErrors ? null : links, errors, notes, hasErrors, ready, pasted };
};
