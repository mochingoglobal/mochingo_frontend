import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import ProfileFooter from '@/components/public-card/ProfileFooter';

export const metadata: Metadata = { title: 'Profile not found', robots: { index: false, follow: false } };

export default function CardNotFound() {
    return (
        <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-between p-6 font-sans text-center">
            <span aria-hidden />
            <div>
                <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 border border-red-100 flex items-center justify-center mb-4 mx-auto"><AlertCircle size={30} /></div>
                <h1 className="text-2xl font-black text-[#111111] tracking-tight mb-2">Profile Not Found</h1>
                <p className="text-sm text-[#7A746E] max-w-sm mb-6 leading-relaxed">This digital card profile has not been configured yet or does not exist.</p>
                <Link href="/" className="h-12 px-6 rounded-full bg-[#111111] text-[#FAF6F0] font-bold text-sm inline-flex items-center justify-center">Visit Mochingo</Link>
            </div>
            <ProfileFooter />
        </div>
    );
}
