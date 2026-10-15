'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import CardSetupWizard from '@/components/CardSetupWizard';
import { Loader2 } from 'lucide-react';

function CardSetupPageContent() {
    const searchParams = useSearchParams();
    const token = searchParams.get('token');

    return <CardSetupWizard token={token} />;
}

export default function CardSetupPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center font-sans">
                    <Loader2 size={32} className="animate-spin text-[#111111] mb-3" />
                    <span className="text-xs font-bold uppercase tracking-widest text-[#8E877F]">
                        Loading Card Setup…
                    </span>
                </div>
            }
        >
            <CardSetupPageContent />
        </Suspense>
    );
}
