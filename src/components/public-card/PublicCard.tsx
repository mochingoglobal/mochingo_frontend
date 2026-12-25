'use client';

import type { AvailableCard } from '@/lib/publicCard';
import ProfileUnavailable from '@/components/card-studio/ProfileUnavailable';
import OwnerBar from './OwnerBar';
import ShareDialog from './ShareDialog';
import { PROFILE_RENDERERS } from './renderers';
import { useCardActions } from './useCardActions';

/**
 * Draws a live card with the renderer of its published template. A template without a renderer is never replaced by another design; it is shown as unavailable.
 */
export default function PublicCard({ token, data }: { token: string; data: AvailableCard }) {
    const { profile: card } = data;
    const actions = useCardActions(card);

    const Renderer = PROFILE_RENDERERS[data.template_key];
    if (!Renderer) return <ProfileUnavailable reason="template_unavailable" />;

    return (
        <div className="@container min-h-screen font-sans flex flex-col relative overflow-x-hidden">
            <OwnerBar ownerId={card.owner_id} token={token} daysLeft={data.days_left} />
            <Renderer card={card} design={data.design} actions={actions} token={token} />
            {actions.shareOpen && <ShareDialog onClose={actions.closeShare} />}
        </div>
    );
}
