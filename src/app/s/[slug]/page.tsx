'use client';

import { useParams } from 'next/navigation';
import CatalogClient from '@/components/store-public/CatalogClient';

/** Public catalog opened by scanning a store's QR code or opening its link. */
export default function StorePage() {
    const params = useParams();
    const slug = String(params?.slug || '').toLowerCase();
    return <CatalogClient slug={slug} />;
}
