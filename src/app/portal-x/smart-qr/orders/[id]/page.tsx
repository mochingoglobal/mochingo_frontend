'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import BackButton from '@/components/site/BackButton';
import Invoice from '@/components/smart-qr/Invoice';
import { State, adminSmart } from '@/components/admin-smart-qr/shared';

export default function AdminSmartOrderPage() {
    const { id } = useParams<{ id: string }>();
    const order = useQuery({ queryKey: ['admin-smart', 'order', id], queryFn: () => adminSmart.order(id), retry: false });
    if (!order.data) return <State query={order} />;
    return (
        <div className="text-mochingo-rich-black">
            <BackButton fallback="/portal-x/smart-qr" className="mb-4 text-mochingo-warm-oat" />
            <Invoice order={order.data} />
        </div>
    );
}
