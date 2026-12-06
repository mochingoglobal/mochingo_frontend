'use client';

import { useState } from 'react';
import { AuditTab, OrdersTab, OverviewTab } from '@/components/admin-smart-qr/ActivityTabs';
import { CouponsTab, PackagesTab } from '@/components/admin-smart-qr/CatalogTabs';
import CustomersTab from '@/components/admin-smart-qr/CustomersTab';
import PricingTab from '@/components/admin-smart-qr/PricingTab';
import { chip, muted } from '@/components/admin-smart-qr/shared';

const TABS = [
    { key: 'overview', label: 'Overview', view: <OverviewTab /> },
    { key: 'customers', label: 'Customers', view: <CustomersTab /> },
    { key: 'orders', label: 'Orders', view: <OrdersTab /> },
    { key: 'pricing', label: 'Pricing and GST', view: <PricingTab /> },
    { key: 'packages', label: 'Packages', view: <PackagesTab /> },
    { key: 'coupons', label: 'Coupons', view: <CouponsTab /> },
    { key: 'audit', label: 'Activity log', view: <AuditTab /> },
];

export default function AdminSmartQrPage() {
    const [tab, setTab] = useState('overview');
    return (
        <div className="space-y-5 text-mochingo-warm-oat">
            <div>
                <h1 className="text-3xl font-black tracking-tight">Smart QR</h1>
                <p className={`mt-1 text-sm ${muted}`}>Customer-bought dynamic QR codes: pricing, sales and customers. This is separate from QR Management.</p>
            </div>
            <div role="tablist" aria-label="Smart QR sections" className="flex gap-2 overflow-x-auto pb-1">
                {TABS.map((t) => (
                    <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`${chip(tab === t.key)} shrink-0`}>
                        {t.label}
                    </button>
                ))}
            </div>
            <div role="tabpanel">{TABS.find((t) => t.key === tab)?.view}</div>
        </div>
    );
}
