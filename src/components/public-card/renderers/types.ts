import type { ComponentType } from 'react';
import type { PublicCardProfile } from '@/lib/publicCard';
import type { CardDesignData } from '@/types/card-design.types';
import type { CardActions } from '../useCardActions';

/**
 * What every template renderer receives. A template draws the card; it never fetches data or checks access.
 * The same props drive the public page and the editor's live preview.
 */
export interface RendererProps {
    card: PublicCardProfile;
    /** Colours in use (template defaults with the customer's choices on top), photos, options and the links to show. */
    design: CardDesignData;
    actions: CardActions;
    token: string;
    /** true in the editor: nothing is clickable and empty fields show a quiet placeholder instead of disappearing. */
    preview?: boolean;
}

export type ProfileRenderer = ComponentType<RendererProps>;
