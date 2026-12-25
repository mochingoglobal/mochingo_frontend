import { fontJost, fontPlayfair, fontPoppins } from '@/lib/cardFonts';
import { createShowcase, type ShowcaseStyle } from './ThemedShowcase';
import type { ShowcaseViews } from './types';

const serif = `${fontJost.className} ${fontPlayfair.variable}`;
/** Serif titles on desktop (the reference's grid), bold sans on phones. */
const SERIF_LIST = 'font-bold @3xl:font-normal @3xl:[font-family:var(--font-playfair)]';

const STYLES: Record<string, ShowcaseStyle> = {
    breeze: { body: '', heading: 'font-extrabold', listTitle: 'font-bold', ink: 'accent', radius: 'rounded-xl', button: 'rounded-xl', subtitle: 'role' },
    olive: { body: serif, heading: `${fontPlayfair.className} font-normal`, listTitle: SERIF_LIST, ink: 'accent', radius: 'rounded-xl', button: 'rounded-lg' },
    nocturne: { body: serif, heading: `${fontPlayfair.className} font-normal`, listTitle: SERIF_LIST, ink: 'text', radius: 'rounded-lg', button: 'rounded-sm' },
    atlas: { body: serif, heading: `${fontPlayfair.className} font-normal`, listTitle: SERIF_LIST, ink: 'accent', radius: 'rounded-2xl', button: 'rounded-2xl' },
    pulse: { body: fontPoppins.className, heading: 'font-bold tracking-tight', listTitle: 'font-bold', ink: 'text', radius: 'rounded-2xl', button: 'rounded-full' },
    muse: { body: serif, heading: `${fontPlayfair.className} italic font-medium`, listTitle: 'font-bold @3xl:font-medium @3xl:italic @3xl:[font-family:var(--font-playfair)]', ink: 'accent', radius: 'rounded-xl', button: 'rounded-xl', subtitle: 'stats' },
    paper: { body: fontPoppins.className, heading: 'font-bold tracking-tight', listTitle: 'font-bold', ink: 'text', radius: 'rounded-lg', button: 'rounded-md' },
};

/**
 * Template key → how its showcase pages look. The backend only serves showcase pages for released templates
 * (`rendererReady`), so a template is released once both its profile and its showcase are drawn here.
 */
export const SHOWCASE_VIEWS: Record<string, ShowcaseViews> = Object.fromEntries(Object.entries(STYLES).map(([key, style]) => [key, createShowcase(style)]));
