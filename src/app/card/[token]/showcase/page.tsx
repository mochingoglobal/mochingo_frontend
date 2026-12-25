import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { PublicShowcaseListPage } from '@/components/public-card/showcase/PublicShowcasePages';
import { buildShowcaseMetadata, loadShowcase } from '@/lib/publicShowcase';

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ link?: string | string[] }> };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;

/** Never prerendered or cached: expiry, revocation and hidden items must show up on the very next request. */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    await connection();
    const { token } = await params;
    return buildShowcaseMetadata(token.toLowerCase(), await loadShowcase(token.toLowerCase(), one((await searchParams).link)));
}

export default async function ShowcasePage({ params, searchParams }: Props) {
    await connection();
    const { token: raw } = await params;
    const token = raw.toLowerCase();
    if (raw !== token) redirect(`/card/${token}/showcase${one((await searchParams).link) ? `?link=${one((await searchParams).link)}` : ''}`);
    const link = one((await searchParams).link);
    const data = await loadShowcase(token, link);
    // Not available (expired, revoked, blocked, hidden or not released): the card page explains why, if it can.
    if (!data) redirect(`/card/${token}`);
    return <PublicShowcaseListPage token={token} data={data} link={link} />;
}
