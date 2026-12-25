import type { ComponentType } from 'react';
import type { PublicShowcaseItem, ShowcaseHeader } from '@/types/card-showcase.types';
import type { Go } from './Nav';

export interface ShowcaseListProps {
    header: ShowcaseHeader;
    items: PublicShowcaseItem[];
    /** Where the "Back to profile" link goes and where each item leads. */
    back: Go;
    open: (item: PublicShowcaseItem) => Go;
    /** Editor preview: shows hints for empty content. */
    preview?: boolean;
}

export interface ShowcaseDetailProps {
    header: ShowcaseHeader;
    items: PublicShowcaseItem[];
    item: PublicShowcaseItem;
    back: Go;
    open: (item: PublicShowcaseItem) => Go;
    preview?: boolean;
}

/** How a template draws its showcase: the listing and one item. Each template supplies its own presentation. */
export interface ShowcaseViews {
    List: ComponentType<ShowcaseListProps>;
    Detail: ComponentType<ShowcaseDetailProps>;
}
