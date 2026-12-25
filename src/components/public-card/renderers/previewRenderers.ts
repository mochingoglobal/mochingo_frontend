import AtlasRenderer from './AtlasRenderer';
import BreezeRenderer from './BreezeRenderer';
import ClassicRenderer from './ClassicRenderer';
import MuseRenderer from './MuseRenderer';
import NocturneRenderer from './NocturneRenderer';
import OliveRenderer from './OliveRenderer';
import PaperRenderer from './PaperRenderer';
import PulseRenderer from './PulseRenderer';
import type { ProfileRenderer } from './types';

/**
 * Every template's design, for the editor's live preview (and for locked-template previews before purchase).
 * This is NOT what the public sees: `PROFILE_RENDERERS` in ./index.ts lists the released templates, and the backend
 * refuses to publish a template whose `rendererReady` is false. A template moves from here to there when it is released.
 */
export const PREVIEW_RENDERERS: Record<string, ProfileRenderer> = {
    classic: ClassicRenderer,
    breeze: BreezeRenderer,
    olive: OliveRenderer,
    nocturne: NocturneRenderer,
    atlas: AtlasRenderer,
    pulse: PulseRenderer,
    muse: MuseRenderer,
    paper: PaperRenderer,
};
