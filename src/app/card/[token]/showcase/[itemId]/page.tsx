import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { PublicShowcaseDetailPage } from '@/components/public-card/showcase/PublicShowcasePages';
import { buildShowcaseItemMetadata, loadShowcase, loadShowcaseItem } from '@/lib/publicShowcase';

type Props = { params: Promise<{ token: string; itemId: string }>; searchParams: Promise<{ link?: string | string[] }> };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    await connection();
    const { token, itemId } = await params;
    return buildShowcaseItemMetadata(token.toLowerCase(), await loadShowcaseItem(token.toLowerCase(), itemId, one((await searchParams).link)));
}

export default async function ShowcaseItemPage({ params, searchParams }: Props) {
    await connection();
    const { token: raw, itemId } = await params;
    const token = raw.toLowerCase();
    const link = one((await searchParams).link);
    if (raw !== token) redirect(`/card/${token}/showcase/${itemId}${link ? `?link=${link}` : ''}`);
    const [detail, list] = await Promise.all([loadShowcaseItem(token, itemId, link), loadShowcase(token, link)]);
    if (!detail || !list) notFound();
    return <PublicShowcaseDetailPage token={token} data={detail} items={list.items} link={link} />;
}
