import { UnavailableReason } from '@/types/card-studio.types';

/**
 * Shown instead of a digital card whose premium template cannot be shown (subscription expired, access revoked...).
 * The server sends no profile data for these cards, so nothing private is on this page. Reused by any public
 * page of a card (profile now; showcase and detail pages later).
 */
export default function ProfileUnavailable({ reason }: { reason: UnavailableReason }) {
    const message =
        reason === 'subscription_expired'
            ? "This digital card's subscription has expired."
            : reason === 'access_revoked'
              ? 'This digital card is not available right now.'
              : 'This digital card is not available yet.';
    return (
        <main className="min-h-screen bg-[#FAF6F0] text-[#111111] flex flex-col items-center justify-between px-6 py-12 font-sans">
            <div />
            <div className="w-full max-w-[390px] bg-white rounded-[32px] p-8 border border-[#E8E1D8] shadow-[0_12px_36px_rgba(0,0,0,0.05)] text-center">
                <h1 className="text-2xl font-black tracking-tight mb-3">Profile unavailable</h1>
                <p className="text-[14px] text-[#5E5851] leading-relaxed">{message}</p>
                <p className="text-[14px] text-[#5E5851] leading-relaxed mt-1">Please check back later.</p>
            </div>
            <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#B0A79C]">Powered by Mochingo</p>
        </main>
    );
}
