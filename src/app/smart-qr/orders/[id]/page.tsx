'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RequireCustomer, SmartShell, Loading, ErrorNote } from '@/components/smart-qr/ui';
import Invoice from '@/components/smart-qr/Invoice';
import { errorText, smartApi } from '@/lib/smartQrApi';

export default function OrderPage() {
    return (
        <SmartShell back={{ fallback: '/smart-qr/dashboard' }}>
            <RequireCustomer title="Sign in to see this order">
                <OrderView />
            </RequireCustomer>
        </SmartShell>
    );
}

function OrderView() {
    const { id } = useParams<{ id: string }>();
    const order = useQuery({ queryKey: ['smart-order', id], queryFn: () => smartApi.order(id), retry: false });
    if (order.isPending) return <Loading />;
    if (order.isError) return <ErrorNote>{errorText(order.error)}</ErrorNote>;
    return <Invoice order={order.data} />;
}
