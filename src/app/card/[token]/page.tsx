import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import ProfileUnavailable from '@/components/card-studio/ProfileUnavailable';
import { BlockedScreen, CardExpiredScreen } from '@/components/public-card/StatusScreens';
import PublicCard from '@/components/public-card/PublicCard';
import { buildCardMetadata, loadPublicCard } from '@/lib/publicCard';

type Props = { params: Promise<{ token: string }> };

/** Never prerendered or cached: expiry and revocation must show up on the very next request. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    await connection();
    const { token } = await params;
    return buildCardMetadata(token.toLowerCase(), await loadPublicCard(token.toLowerCase()));
}

export default async function DigitalCardPage({ params }: Props) {
    await connection();
    const { token: raw } = await params;
    const token = raw.toLowerCase();
    // Tokens are stored in lower case. Any other spelling (typed or printed) goes to the one canonical address.
    if (raw !== token) redirect(`/card/${token}`);

    const data = await loadPublicCard(token);
    if (!data) notFound();
    if (!data.available) return <ProfileUnavailable reason={data.unavailable_reason} />;
    // Blocked and expired cards get their own screens, and only what those screens need is sent to the browser:
    // the rest of the profile (phone, email...) never leaves the server for a card that is not live.
    if (data.is_blocked) return <BlockedScreen token={token} phone={data.support_phone} />;
    if (data.is_expired) return <CardExpiredScreen token={token} phone={data.support_phone} name={data.profile.name} ownerId={data.profile.owner_id} />;
    return <PublicCard token={token} data={data} />;
}
