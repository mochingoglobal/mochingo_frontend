'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QrEditor from '@/components/smart-qr/QrEditor';
import { State, adminSmart, secondary } from '@/components/admin-smart-qr/shared';
import { expiryText } from '@/lib/smartQrApi';

/** Admin edits and downloads a Smart QR for a customer (allowed even after expiry). */
export default function AdminSmartQrEditPage() {
    const { id } = useParams<{ id: string }>();
    const client = useQueryClient();
    const query = useQuery({ queryKey: ['admin-smart-qr', id], queryFn: () => adminSmart.qr(id), retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false });

    return (
        <div className="space-y-4">
            <Link href="/portal-x/smart-qr" className={secondary}>Back to Smart QR</Link>
            {query.data ? (
                <div className="rounded-3xl bg-mochingo-warm-oat p-3 text-mochingo-rich-black sm:p-5">
                    <h1 className="text-2xl font-black tracking-tight">{query.data.qr.label}</h1>
                    <p className="mb-4 text-sm text-mochingo-rich-black/65">{expiryText(query.data.licence.expires_at)}</p>
                    <QrEditor
                        key={query.data.qr.id}
                        qr={query.data.qr}
                        locked={false}
                        save={(patch) => adminSmart.updateQr(id, patch)}
                        loadAnalytics={(days) => adminSmart.analytics(id, days)}
                        onSaved={() => void client.invalidateQueries({ queryKey: ['admin-smart'] })}
                    />
                </div>
            ) : <State query={query} />}
        </div>
    );
}
