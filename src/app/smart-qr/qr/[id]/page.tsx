'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QrEditor from '@/components/smart-qr/QrEditor';
import { LevelSwitch } from '@/components/smart-qr/PlanTools';
import { ErrorNote, Loading, RequireCustomer, SmartShell, btnLine } from '@/components/smart-qr/ui';
import { errorText, expiryText, freeAllowance, smartApi, type SmartLevel } from '@/lib/smartQrApi';
import { useSmartCartStore } from '@/store/smartCartStore';

export default function SmartQrPage() {
    return (
        <SmartShell wide back={{ fallback: '/smart-qr/dashboard' }}>
            <RequireCustomer title="Sign in to manage this QR">
                <QrView />
            </RequireCustomer>
        </SmartShell>
    );
}

function QrView() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const queryClient = useQueryClient();
    const setCart = useSmartCartStore((s) => s.setCart);
    const [switching, setSwitching] = useState(false);
    const [switchError, setSwitchError] = useState<string | null>(null);
    // Not refetched on focus: the editor keeps what the person is typing, and the logo can be large.
    const query = useQuery({ queryKey: ['smart-qr', id], queryFn: () => smartApi.qr(id), retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false });

    if (query.isPending) return <Loading />;
    if (query.isError) return <ErrorNote>{errorText(query.error)}</ErrorNote>;
    const { qr, licence } = query.data;
    const noSpotsLeft = licence.slots.count + licence.slots.analytics > 0
        && freeAllowance(licence, 'count') + freeAllowance(licence, 'analytics') === 0;

    /** Turns scan counting on, off or to full analytics for this QR (uses or frees one spot on the plan). */
    const switchLevel = async (level: SmartLevel) => {
        setSwitching(true);
        setSwitchError(null);
        try {
            await smartApi.setQrLevel(qr.id, level);
            await query.refetch();
            void queryClient.invalidateQueries({ queryKey: ['smart-dashboard'] });
        } catch (err) {
            setSwitchError(errorText(err));
        } finally {
            setSwitching(false);
        }
    };

    return (
        <>
            <h1 className="break-words text-3xl font-black tracking-tighter sm:text-5xl">{qr.label}</h1>
            <p className="mt-2 text-sm text-mochingo-rich-black/65">{expiryText(licence.expires_at)}</p>

            {licence.expired && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-700 p-4 text-white">
                    <p className="text-sm font-semibold">This QR has expired. Renew the plan to change it or download it again.</p>
                    <button
                        type="button"
                        className="min-h-[44px] rounded-full bg-white px-5 text-sm font-bold text-red-700"
                        onClick={() => { setCart({ kind: 'renew', licence_id: licence.id }); router.push('/smart-qr/checkout'); }}
                    >
                        Renew
                    </button>
                </div>
            )}

            <div className="mt-6">
                <QrEditor
                    key={qr.id}
                    qr={qr}
                    locked={licence.expired}
                    save={(patch) => smartApi.updateQr(qr.id, patch)}
                    loadAnalytics={(days) => smartApi.analytics(qr.id, days)}
                    onSaved={() => void queryClient.invalidateQueries({ queryKey: ['smart-dashboard'] })}
                    levelAction={!licence.expired && (
                        <div className="space-y-2">
                            <p className="text-sm font-bold">Scan counting</p>
                            <LevelSwitch value={qr.level} licence={licence} name={qr.label} busy={switching} onPick={switchLevel} />
                            <p className="max-w-xs text-xs text-mochingo-rich-black/60">
                                {noSpotsLeft ? 'All spots are in use. Turn one off on another QR to use it here.' : 'Turn it off here and give the spot to another QR any time.'}
                            </p>
                            {switchError && <p role="alert" className="text-xs font-semibold text-red-700">{switchError}</p>}
                            <Link href="/smart-qr/dashboard" className={`${btnLine} !min-h-[36px] !px-4 !text-xs`}>Manage all QR codes</Link>
                        </div>
                    )}
                />
            </div>
        </>
    );
}
