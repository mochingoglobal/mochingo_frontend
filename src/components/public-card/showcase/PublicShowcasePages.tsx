'use client';

import type { PublicShowcaseDetail, PublicShowcaseList } from '@/types/card-showcase.types';
import { SHOWCASE_VIEWS } from './index';

const base = (token: string) => `/card/${token}`;
/** Keeps the visitor inside the photo button they came from. */
const withLink = (path: string, link?: string) => (link ? `${path}?link=${encodeURIComponent(link)}` : path);

/** The wrapper every showcase page shares: a container-query root so the layout follows the page width. */
function Root({ children }: { children: React.ReactNode }) {
    return <div className="@container min-h-screen font-sans flex flex-col relative overflow-x-hidden">{children}</div>;
}

export function PublicShowcaseListPage({ token, data, link }: { token: string; data: PublicShowcaseList; link?: string }) {
    const views = SHOWCASE_VIEWS[data.template_key];
    if (!views) return null;
    const { List } = views;
    return (
        <Root>
            <List header={data} items={data.items} back={{ href: base(token) }} open={(item) => ({ href: withLink(`${base(token)}/showcase/${item.id}`, link) })} />
        </Root>
    );
}

export function PublicShowcaseDetailPage({ token, data, items, link }: { token: string; data: PublicShowcaseDetail; items: PublicShowcaseList['items']; link?: string }) {
    const views = SHOWCASE_VIEWS[data.template_key];
    if (!views) return null;
    const { Detail } = views;
    return (
        <Root>
            <Detail header={data} items={items} item={data.item} back={{ href: withLink(`${base(token)}/showcase`, link) }} open={(item) => ({ href: withLink(`${base(token)}/showcase/${item.id}`, link) })} />
        </Root>
    );
}
