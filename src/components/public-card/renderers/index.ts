import ClassicRenderer from './ClassicRenderer';
import MuseRenderer from './MuseRenderer';
import OliveRenderer from './OliveRenderer';
import PaperRenderer from './PaperRenderer';
import type { ProfileRenderer } from './types';

/**
 * Template key → public renderer. A premium template gets an entry here in the phase that ships its design.
 * No entry means "not released": the card is shown as unavailable, never as a different design.
 * Keep in step with `rendererReady` in the backend registry (mochingo_backend/src/config/card-studio.config.ts).
 */
export const PROFILE_RENDERERS: Record<string, ProfileRenderer> = {
    classic: ClassicRenderer,
    olive: OliveRenderer,
    muse: MuseRenderer,
    paper: PaperRenderer,
};
