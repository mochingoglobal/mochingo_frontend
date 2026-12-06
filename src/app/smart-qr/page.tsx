import type { Metadata } from 'next';
import PricingView from '@/components/smart-qr/PricingView';
import { SmartShell } from '@/components/smart-qr/ui';

export const metadata: Metadata = {
    title: 'Smart QR plans',
    description: 'QR codes you can re-point after printing, with optional scan counts and charts.',
};

export default function SmartQrPricingPage() {
    return (
        <SmartShell back={{ fallback: '/qr-generator' }}>
            <PricingView />
        </SmartShell>
    );
}
