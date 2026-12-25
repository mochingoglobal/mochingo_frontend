'use client';

import Link from 'next/link';
import { AlertCircle, PhoneCall } from 'lucide-react';
import { IconWhatsApp } from '@/components/BrandIcons';
import ProfileFooter from './ProfileFooter';
import { useIsOwner } from './OwnerBar';

const Frame = ({ children }: { children: React.ReactNode }) => (
    <div className="min-h-screen bg-[#FAF6F0] text-[#111111] flex flex-col items-center justify-between px-6 py-12 font-sans">
        <span aria-hidden />
        <div className="w-full max-w-[390px] bg-white rounded-[32px] p-7 border border-[#E8E1D8] shadow-[0_12px_36px_rgba(0,0,0,0.05)] text-center my-8">{children}</div>
        <ProfileFooter />
    </div>
);

const Support = ({ phone, label, message }: { phone: string; label: string; message: string }) => (
    <>
        <div className="bg-[#FAF6F0] border border-[#E8E1D8] rounded-2xl p-4 mb-6 text-left">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E877F] block mb-1">{label}</span>
            <span className="text-[18px] font-black font-mono tracking-tight">{phone}</span>
        </div>
        <div className="space-y-3">
            <a href={`tel:${phone}`} className="w-full h-13 rounded-2xl bg-[#111111] text-[#FAF6F0] font-bold text-[14px] flex items-center justify-center gap-2.5 shadow-md"><PhoneCall size={18} />Call Mochingo ({phone})</a>
            <a href={`https://wa.me/91${phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="w-full h-13 rounded-2xl bg-[#25D366] text-white font-bold text-[14px] flex items-center justify-center gap-2.5 shadow-md"><IconWhatsApp size={18} className="fill-current" />WhatsApp Support</a>
        </div>
    </>
);

export function BlockedScreen({ token, phone }: { token: string; phone: string }) {
    return (
        <Frame>
            <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200 text-zinc-800 flex items-center justify-center mx-auto mb-5"><AlertCircle size={32} /></div>
            <div className="inline-flex px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-800 text-[11px] font-extrabold uppercase tracking-wider mb-3">Card Deactivated</div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight mb-2">Profile Blocked</h1>
            <p className="text-[13.5px] text-[#7A746E] leading-relaxed mb-6">This digital profile has been temporarily deactivated by the administrator. Please connect with Mochingo to reactivate your digital card.</p>
            <Support phone={phone} label="Mochingo Helpdesk" message={`Hello Mochingo, my Digital Card profile has been blocked (Token: ${token}). Please assist me.`} />
        </Frame>
    );
}

export function CardExpiredScreen({ token, phone, name, ownerId }: { token: string; phone: string; name?: string; ownerId: string }) {
    const isOwner = useIsOwner(ownerId);
    return (
        <Frame>
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-5"><AlertCircle size={32} /></div>
            <div className="inline-flex px-3 py-1 rounded-full bg-red-50 border border-red-100 text-red-600 text-[11px] font-extrabold uppercase tracking-wider mb-3">Subscription Expired</div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight mb-2">{name ? `${name}'s Card is Inactive` : 'Digital Card Inactive'}</h1>
            <p className="text-[13.5px] text-[#7A746E] leading-relaxed mb-6">This digital card was valid for a yearly period of 365 days and has now expired. Please connect with Mochingo to renew your subscription.</p>
            <Support phone={phone} label="Mochingo Renewal Hotline" message={`Hello Mochingo, I want to renew my Digital Card subscription (Token: ${token}).`} />
            {isOwner && <Link href={`/card?token=${token}&edit=true`} className="w-full h-11 rounded-2xl border border-[#D8D0C5] font-bold text-[13px] flex items-center justify-center mt-3">Edit Card Information</Link>}
        </Frame>
    );
}
