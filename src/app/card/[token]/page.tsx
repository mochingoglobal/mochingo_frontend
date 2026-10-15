'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
    Phone, 
    Mail, 
    Globe, 
    MapPin, 
    ChevronRight, 
    Share2, 
    UserPlus, 
    Edit3, 
    AlertCircle, 
    Check, 
    X, 
    MessageCircle, 
    Copy, 
    QrCode as QrCodeIcon,
    Calendar,
    PhoneCall
} from 'lucide-react';
import { IconInstagram, IconWhatsApp } from '@/components/BrandIcons';
import api from '@/lib/api';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';

interface CardProfileData {
    _id?: string;
    owner_id: string;
    qr_token: string;
    photo_url?: string;
    name?: string;
    role?: string;
    mobile_number?: string;
    email?: string;
    website?: string;
    instagram?: string;
    location?: string;
    activated_at: string;
    expires_at: string;
    subscription_days: number;
    is_active: boolean;
}

export default function DigitalCardViewPage() {
    const params = useParams();
    const router = useRouter();
    const token = (params?.token as string)?.toLowerCase();

    const { user, isAuthenticated } = useConsumerAuthStore();

    const [card, setCard] = useState<CardProfileData | null>(null);
    const [isExpired, setIsExpired] = useState(false);
    const [isBlocked, setIsBlocked] = useState(false);
    const [daysLeft, setDaysLeft] = useState(365);
    const [supportPhone, setSupportPhone] = useState('7012254579');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Share modal state
    const [showShareModal, setShowShareModal] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!token) return;

        const fetchCard = async () => {
            try {
                setIsLoading(true);
                const res = await api.get(`/card/public/${token}`);
                const data = res.data?.data;
                if (data?.profile) {
                    setCard(data.profile);
                    setIsExpired(Boolean(data.is_expired));
                    setIsBlocked(Boolean(data.is_blocked));
                    setDaysLeft(data.days_left ?? 365);
                    if (data.support_phone) {
                        setSupportPhone(data.support_phone);
                    }
                } else {
                    setError('Card profile not found');
                }
            } catch (err: any) {
                setError(err.response?.data?.message || 'Failed to load card profile');
            } finally {
                setIsLoading(false);
            }
        };

        fetchCard();
    }, [token]);

    const isOwner = Boolean(
        isAuthenticated &&
        user &&
        card &&
        (String(card.owner_id) === String(user.id) || String(card.owner_id) === String((user as any)._id))
    );

    // ── Generate vCard for "Save Contact" ─────────────────────────────────────
    const handleSaveContact = () => {
        if (!card) return;

        const fullName = card.name?.trim() || 'Contact';
        const nameParts = fullName.split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';

        let vcard = 'BEGIN:VCARD\r\n';
        vcard += 'VERSION:3.0\r\n';
        vcard += `FN:${fullName}\r\n`;
        vcard += `N:${lastName};${firstName};;;\r\n`;

        if (card.role) {
            vcard += `TITLE:${card.role}\r\n`;
        }
        if (card.mobile_number) {
            vcard += `TEL;TYPE=CELL,VOICE:${card.mobile_number}\r\n`;
        }
        if (card.email) {
            vcard += `EMAIL;TYPE=INTERNET,WORK:${card.email}\r\n`;
        }
        if (card.website) {
            let webUrl = card.website.trim();
            if (!/^https?:\/\//i.test(webUrl)) webUrl = `https://${webUrl}`;
            vcard += `URL:${webUrl}\r\n`;
        }
        if (card.location) {
            vcard += `ADR;TYPE=WORK:;;${card.location};;;;\r\n`;
        }
        if (card.instagram) {
            vcard += `X-SOCIALPROFILE;type=instagram:https://instagram.com/${card.instagram.replace(/^@/, '')}\r\n`;
        }
        vcard += 'NOTE:Mochingo Digital Profile\r\n';
        vcard += 'END:VCARD\r\n';

        const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fullName.replace(/[^a-zA-Z0-9_-]/g, '_')}.vcf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // ── Share Card Handler ──────────────────────────────────────────────────
    const handleShare = async () => {
        const shareUrl = window.location.href;
        const shareTitle = card?.name ? `${card.name} | Mochingo Digital Profile` : 'Mochingo Digital Profile';
        const shareText = `${card?.name || 'Contact'} - ${card?.role || 'Digital Profile'}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            } catch {
                // Fallback to modal if user cancelled or unsupported
            }
        }
        setShowShareModal(true);
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // ── Helper to format clean display link ─────────────────────────────────
    const formatUrlDisplay = (url?: string) => {
        if (!url) return '';
        return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
    };

    // ── Format Instagram handle ─────────────────────────────────────────────
    const formatInstagramDisplay = (handle?: string) => {
        if (!handle) return '';
        const clean = handle.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, '').replace(/^@/, '');
        return `@${clean}`;
    };

    const getInstagramUrl = (handle?: string) => {
        if (!handle) return '#';
        const clean = handle.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, '').replace(/^@/, '');
        return `https://instagram.com/${clean}`;
    };

    const getWebsiteUrl = (url?: string) => {
        if (!url) return '#';
        return /^https?:\/\//i.test(url) ? url : `https://${url}`;
    };

    // ── Loading Skeleton ────────────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 font-sans">
                <div className="w-10 h-10 border-3 border-[#D8D0C5] border-t-[#111111] rounded-full animate-spin mb-4" />
                <span className="text-xs font-bold uppercase tracking-widest text-[#8E877F]">
                    Loading profile…
                </span>
            </div>
        );
    }

    // ── Error State ─────────────────────────────────────────────────────────
    if (error || !card) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 font-sans text-center">
                <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 border border-red-100 flex items-center justify-center mb-4">
                    <AlertCircle size={30} />
                </div>
                <h1 className="text-2xl font-black text-[#111111] tracking-tight mb-2">Profile Not Found</h1>
                <p className="text-sm text-[#7A746E] max-w-sm mb-6 leading-relaxed">
                    This digital card profile has not been configured yet or does not exist.
                </p>
                <a
                    href="/"
                    className="h-12 px-6 rounded-full bg-[#111111] text-[#FAF6F0] font-bold text-sm inline-flex items-center justify-center transition-transform active:scale-95"
                >
                    Visit Mochingo
                </a>
            </div>
        );
    }

    // ── BLOCKED / DEACTIVATED STATE ──────────────────────────────────────────
    if (isBlocked) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] text-[#111111] flex flex-col items-center justify-between px-6 py-12 font-sans selection:bg-[#111111] selection:text-[#FAF6F0]">
                {/* Header Brand */}
                <div className="text-center pt-4">
                    <h2 className="text-[28px] font-black tracking-tight leading-none text-[#111111]">
                        mochingo.
                    </h2>
                    <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#8E877F] mt-1.5">
                        DIGITAL PROFILE
                    </p>
                    <div className="w-12 h-[1.5px] bg-[#D8D0C5] rounded-full mx-auto mt-2" />
                </div>

                {/* Blocked Notification Card */}
                <div className="w-full max-w-[390px] bg-white rounded-[32px] p-7 border border-[#E8E1D8] shadow-[0_12px_36px_rgba(0,0,0,0.05)] text-center my-8">
                    <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200 text-zinc-800 flex items-center justify-center mx-auto mb-5 shadow-xs">
                        <AlertCircle size={32} />
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-800 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
                        Card Deactivated
                    </div>

                    <h1 className="text-xl sm:text-2xl font-black text-[#111111] tracking-tight mb-2">
                        Profile Blocked
                    </h1>

                    <p className="text-[13.5px] text-[#7A746E] leading-relaxed mb-6">
                        This digital profile has been temporarily deactivated by the administrator.
                        Please connect with Mochingo to reactivate your digital card.
                    </p>

                    {/* Support Contact Box */}
                    <div className="bg-[#FAF6F0] border border-[#E8E1D8] rounded-2xl p-4 mb-6 text-left">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E877F] block mb-1">
                            Mochingo Helpdesk
                        </span>
                        <div className="flex items-center justify-between">
                            <span className="text-[18px] font-black text-[#111111] font-mono tracking-tight">
                                {supportPhone}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-100">
                                Support Active
                            </span>
                        </div>
                    </div>

                    {/* Direct Contact CTAs */}
                    <div className="space-y-3">
                        <a
                            href={`tel:${supportPhone}`}
                            className="w-full h-13 rounded-2xl bg-[#111111] hover:bg-black text-[#FAF6F0] font-bold text-[14px] flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.98]"
                        >
                            <PhoneCall size={18} />
                            Call Mochingo ({supportPhone})
                        </a>

                        <a
                            href={`https://wa.me/91${supportPhone}?text=${encodeURIComponent(
                                `Hello Mochingo, my Digital Card profile has been blocked (Token: ${token}). Please assist me.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full h-13 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-[14px] flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.98]"
                        >
                            <IconWhatsApp size={18} className="fill-current" />
                            WhatsApp Support
                        </a>
                    </div>
                </div>

                {/* Footer */}
                <div className="text-center pb-2">
                    <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#B0A79C]">
                        POWERED BY MOCHINGO.
                    </span>
                </div>
            </div>
        );
    }

    // ── SUBSCRIPTION EXPIRED STATE (Yearly: 365 Days) ────────────────────────
    if (isExpired) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] text-[#111111] flex flex-col items-center justify-between px-6 py-12 font-sans selection:bg-[#111111] selection:text-[#FAF6F0]">
                {/* Header Brand */}
                <div className="text-center pt-4">
                    <h2 className="text-[28px] font-black tracking-tight leading-none text-[#111111]">
                        mochingo.
                    </h2>
                    <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#8E877F] mt-1.5">
                        DIGITAL PROFILE
                    </p>
                    <div className="w-12 h-[1.5px] bg-[#D8D0C5] rounded-full mx-auto mt-2" />
                </div>

                {/* Expired Notification Card */}
                <div className="w-full max-w-[390px] bg-white rounded-[32px] p-7 border border-[#E8E1D8] shadow-[0_12px_36px_rgba(0,0,0,0.05)] text-center my-8">
                    <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-5 shadow-xs">
                        <AlertCircle size={32} />
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-100 text-red-600 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                        Subscription Expired
                    </div>

                    <h1 className="text-xl sm:text-2xl font-black text-[#111111] tracking-tight mb-2">
                        {card.name ? `${card.name}'s Card is Inactive` : 'Digital Card Inactive'}
                    </h1>

                    <p className="text-[13.5px] text-[#7A746E] leading-relaxed mb-6">
                        This digital card was valid for a yearly period of 365 days and has now expired.
                        Please connect with Mochingo to renew your subscription.
                    </p>

                    {/* Support Contact Box */}
                    <div className="bg-[#FAF6F0] border border-[#E8E1D8] rounded-2xl p-4 mb-6 text-left">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E877F] block mb-1">
                            Mochingo Renewal Hotline
                        </span>
                        <div className="flex items-center justify-between">
                            <span className="text-[18px] font-black text-[#111111] font-mono tracking-tight">
                                {supportPhone}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-100">
                                Active Support
                            </span>
                        </div>
                    </div>

                    {/* Direct Contact CTAs */}
                    <div className="space-y-3">
                        <a
                            href={`tel:${supportPhone}`}
                            className="w-full h-13 rounded-2xl bg-[#111111] hover:bg-black text-[#FAF6F0] font-bold text-[14px] flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.98]"
                        >
                            <PhoneCall size={18} />
                            Call Mochingo ({supportPhone})
                        </a>

                        <a
                            href={`https://wa.me/91${supportPhone}?text=${encodeURIComponent(
                                `Hello Mochingo, I want to renew my Digital Card subscription (Token: ${token}).`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full h-13 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-[14px] flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.98]"
                        >
                            <IconWhatsApp size={18} className="fill-current" />
                            WhatsApp Support
                        </a>

                        {isOwner && (
                            <button
                                onClick={() => router.push(`/card?token=${token}&edit=true`)}
                                className="w-full h-11 rounded-2xl border border-[#D8D0C5] text-[#111111] font-bold text-[13px] hover:bg-[#FAF6F0] transition-colors mt-2"
                            >
                                Edit Card Information
                            </button>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="text-center pb-2">
                    <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#B0A79C]">
                        POWERED BY MOCHINGO.
                    </span>
                </div>
            </div>
        );
    }

    // ── ACTIVE DIGITAL PROFILE VIEW (Matching Reference 2) ───────────────────
    return (
        <div className="min-h-screen bg-[#FAF6F0] text-[#111111] font-sans selection:bg-[#111111] selection:text-[#FAF6F0] flex flex-col justify-between relative overflow-x-hidden">
            
            {/* Top Owner Bar if Logged in as Owner */}
            {isOwner && (
                <div className="w-full bg-[#111111] text-[#FAF6F0] px-4 py-2.5 flex items-center justify-between text-xs font-semibold shadow-md z-30">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="opacity-90">
                            Active Card • {daysLeft} days remaining (Yearly Plan)
                        </span>
                    </div>
                    <button
                        onClick={() => router.push(`/card?token=${token}&edit=true`)}
                        className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-full transition-colors active:scale-95"
                    >
                        <Edit3 size={13} />
                        Edit Card
                    </button>
                </div>
            )}

            {/* Main Profile Canvas */}
            <main className="w-full max-w-[430px] mx-auto px-6 pt-10 pb-12 flex-1 flex flex-col items-center justify-between">
                
                {/* ── Mochingo Brand Header ── */}
                <div className="w-full text-center mb-7">
                    <h2 className="text-[26px] sm:text-[28px] font-black tracking-tight leading-none text-[#111111]">
                        mochingo.
                    </h2>
                    <p className="text-[10.5px] font-bold tracking-[0.24em] uppercase text-[#8E877F] mt-1.5">
                        DIGITAL PROFILE
                    </p>
                    <div className="w-12 h-[1.5px] bg-[#D8D0C5] rounded-full mx-auto mt-2.5" />
                </div>

                {/* ── Circular Profile Photo with warm ring glow ── */}
                <div className="relative mb-5 flex flex-col items-center">
                    <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full p-1 bg-gradient-to-b from-[#F3E6D7] to-[#E5D5C4] shadow-[0_12px_30px_rgba(0,0,0,0.06)] border border-[#E0D2C2] flex items-center justify-center">
                        {card.photo_url ? (
                            <img
                                src={card.photo_url}
                                alt={card.name || 'Profile photo'}
                                className="w-full h-full rounded-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full rounded-full bg-[#EFE7DC] flex items-center justify-center text-[#7A746E] text-4xl font-extrabold select-none">
                                {card.name ? card.name.charAt(0).toUpperCase() : 'M'}
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Name & Role ── */}
                <div className="w-full text-center mb-8">
                    <h1 className="text-[25px] sm:text-[27px] font-extrabold text-[#111111] tracking-tight leading-tight">
                        {card.name || 'Digital Profile'}
                    </h1>
                    {card.role && (
                        <p className="text-[14.5px] font-medium text-[#7A746E] mt-1 tracking-normal">
                            {card.role}
                        </p>
                    )}
                </div>

                {/* ── Contact Info Cards (Pills with chevron >) ── */}
                <div className="w-full space-y-3.5 mb-8">
                    {/* Mobile Number */}
                    {card.mobile_number && (
                        <a
                            href={`tel:${card.mobile_number.replace(/\s+/g, '')}`}
                            className="w-full bg-[#FCFAF7] border border-[#E8E1D8] hover:border-[#D6CCC1] rounded-[22px] min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all active:scale-[0.99] group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#F5ECE3] flex items-center justify-center shrink-0 text-[#2B2724] group-hover:bg-[#EFE3D7] transition-colors">
                                <Phone size={18} />
                            </div>
                            <span className="flex-1 text-[14.5px] font-semibold text-[#1C1917] truncate text-left">
                                {card.mobile_number}
                            </span>
                            <ChevronRight size={18} className="text-[#A8A096] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                    )}

                    {/* Email */}
                    {card.email && (
                        <a
                            href={`mailto:${card.email.trim()}`}
                            className="w-full bg-[#FCFAF7] border border-[#E8E1D8] hover:border-[#D6CCC1] rounded-[22px] min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all active:scale-[0.99] group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#F5ECE3] flex items-center justify-center shrink-0 text-[#2B2724] group-hover:bg-[#EFE3D7] transition-colors">
                                <Mail size={18} />
                            </div>
                            <span className="flex-1 text-[14.5px] font-semibold text-[#1C1917] truncate text-left">
                                {card.email}
                            </span>
                            <ChevronRight size={18} className="text-[#A8A096] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                    )}

                    {/* Website */}
                    {card.website && (
                        <a
                            href={getWebsiteUrl(card.website)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full bg-[#FCFAF7] border border-[#E8E1D8] hover:border-[#D6CCC1] rounded-[22px] min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all active:scale-[0.99] group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#F5ECE3] flex items-center justify-center shrink-0 text-[#2B2724] group-hover:bg-[#EFE3D7] transition-colors">
                                <Globe size={18} />
                            </div>
                            <span className="flex-1 text-[14.5px] font-semibold text-[#1C1917] truncate text-left">
                                {formatUrlDisplay(card.website)}
                            </span>
                            <ChevronRight size={18} className="text-[#A8A096] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                    )}

                    {/* Location */}
                    {card.location && (
                        <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.location)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full bg-[#FCFAF7] border border-[#E8E1D8] hover:border-[#D6CCC1] rounded-[22px] min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all active:scale-[0.99] group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#F5ECE3] flex items-center justify-center shrink-0 text-[#2B2724] group-hover:bg-[#EFE3D7] transition-colors">
                                <MapPin size={18} />
                            </div>
                            <span className="flex-1 text-[14.5px] font-semibold text-[#1C1917] truncate text-left">
                                {card.location}
                            </span>
                            <ChevronRight size={18} className="text-[#A8A096] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                    )}

                    {/* Instagram */}
                    {card.instagram && (
                        <a
                            href={getInstagramUrl(card.instagram)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full bg-[#FCFAF7] border border-[#E8E1D8] hover:border-[#D6CCC1] rounded-[22px] min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all active:scale-[0.99] group cursor-pointer"
                        >
                            <div className="w-10 h-10 rounded-full bg-[#F5ECE3] flex items-center justify-center shrink-0 text-[#2B2724] group-hover:bg-[#EFE3D7] transition-colors">
                                <IconInstagram size={18} />
                            </div>
                            <span className="flex-1 text-[14.5px] font-semibold text-[#1C1917] truncate text-left">
                                {formatInstagramDisplay(card.instagram)}
                            </span>
                            <ChevronRight size={18} className="text-[#A8A096] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                    )}
                </div>

                {/* ── Bottom Action Buttons (Share Card & Save Contact) ── */}
                <div className="w-full space-y-3.5 mb-8">
                    {/* Share Card (Outlined Pill) */}
                    <button
                        type="button"
                        onClick={handleShare}
                        className="w-full h-14 rounded-full border border-[#DCD3C7] bg-[#FAF5EE] hover:bg-[#F2EAE0] text-[#1C1917] font-bold text-[13px] tracking-wider uppercase flex items-center justify-center gap-2.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
                    >
                        <Share2 size={17} />
                        SHARE CARD
                    </button>

                    {/* Save Contact (Solid Dark Pill) */}
                    <button
                        type="button"
                        onClick={handleSaveContact}
                        className="w-full h-14 rounded-full bg-[#111111] hover:bg-black text-[#FAF5EE] font-bold text-[15px] flex items-center justify-center gap-2.5 transition-all shadow-xl shadow-black/15 active:scale-[0.98] cursor-pointer"
                    >
                        <UserPlus size={19} />
                        Save Contact
                    </button>
                </div>

                {/* ── Footer ── */}
                <div className="text-center">
                    <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#B0A79C]">
                        POWERED BY MOCHINGO.
                    </span>
                </div>
            </main>

            {/* ── Share Modal (Fallback / Direct Options) ── */}
            {showShareModal && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
                        onClick={() => setShowShareModal(false)}
                    />

                    <div className="relative w-full max-w-sm bg-[#FCFAF7] border border-[#E0D7CC] rounded-[32px] p-6 shadow-2xl animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-extrabold text-[17px] text-[#111111]">Share Digital Profile</h3>
                            <button
                                onClick={() => setShowShareModal(false)}
                                className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center text-[#7A746E] hover:text-[#111111]"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="space-y-3">
                            {/* Copy Link */}
                            <button
                                onClick={copyToClipboard}
                                className="w-full h-13 rounded-2xl bg-white border border-[#E8E1D8] px-4 flex items-center justify-between font-semibold text-[13.5px] hover:border-[#111111] transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <Copy size={18} className="text-[#7A746E]" />
                                    <span>Copy Profile Link</span>
                                </div>
                                {copied ? (
                                    <span className="text-emerald-600 font-bold text-xs flex items-center gap-1">
                                        <Check size={14} /> Copied!
                                    </span>
                                ) : (
                                    <span className="text-xs text-[#8E877F]">Tap to copy</span>
                                )}
                            </button>

                            {/* WhatsApp Share */}
                            <a
                                href={`https://wa.me/?text=${encodeURIComponent(
                                    `Here is my Mochingo Digital Profile: ${window.location.href}`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full h-13 rounded-2xl bg-[#25D366] text-white px-4 flex items-center gap-3 font-semibold text-[13.5px] shadow-sm active:scale-[0.98] transition-transform"
                            >
                                <IconWhatsApp size={20} className="fill-current" />
                                <span>Share on WhatsApp</span>
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
