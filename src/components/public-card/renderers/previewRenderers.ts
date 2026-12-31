import ClassicRenderer from './ClassicRenderer';
import MuseRenderer from './MuseRenderer';
import OliveRenderer from './OliveRenderer';
import PaperRenderer from './PaperRenderer';
import type { ProfileRenderer } from './types';

/**
 * Every template's design, for the editor's live preview (and for locked-template previews before purchase).
 * This is NOT what the public sees: `PROFILE_RENDERERS` in ./index.ts lists the released templates, and the backend
 * refuses to publish a template whose `rendererReady` is false. A template moves from here to there when it is released.
 */
export const PREVIEW_RENDERERS: Record<string, ProfileRenderer> = {
    classic: ClassicRenderer,
    olive: OliveRenderer,
    muse: MuseRenderer,
    paper: PaperRenderer,
};
