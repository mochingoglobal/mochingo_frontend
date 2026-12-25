'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleLogin } from '@react-oauth/google';
import {
    Loader2,
    Camera,
    CheckCircle2,
    AlertCircle,
    LogIn,
    Phone,
    Mail,
    Globe,
    MapPin,
    Share2,
    UserPlus,
    ChevronRight,
    Sparkles,
    Eye,
    X,
    Calendar,
    ArrowRight
} from 'lucide-react';
import { IconInstagram } from '@/components/BrandIcons';
import { useConsumerAuthStore } from '@/store/consumerAuthStore';
import api from '@/lib/api';
import TemplateGallery from '@/components/card-studio/TemplateGallery';
import ClassicColourPicker, { isValidAccent } from '@/components/card-studio/ClassicColourPicker';
import { cardStudioApi, cardApiError } from '@/lib/cardStudioApi';
import CardEditor from '@/components/card-editor/CardEditor';

// Compress image client-side to JPEG ≤ 800px, ~75% quality (keeps payload well under 500KB)
const compressImageToBlob = (file: File, maxPx = 800, quality = 0.75): Promise<Blob> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const ratio = Math.min(maxPx / img.width, maxPx / img.height, 1);
                const w = Math.round(img.width * ratio);
                const h = Math.round(img.height * ratio);
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d')!;
                ctx.drawImage(img, 0, 0, w, h);
                canvas.toBlob(
                    (blob) => (blob ? resolve(blob) : reject(new Error('Compression failed'))),
                    'image/jpeg',
                    quality
                );
            };
            img.onerror = reject;
            img.src = ev.target!.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

interface CardSetupWizardProps {
    token: string | null;
}

export default function CardSetupWizard({ token }: CardSetupWizardProps) {
    const router = useRouter();
    const { user, login, isAuthenticated, _hasHydrated } = useConsumerAuthStore();

    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingExisting, setIsFetchingExisting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);

    // Signed in and already the owner of this card: the full card editor takes over. 'unknown' while checking.
    const [ownerCard, setOwnerCard] = useState<'unknown' | 'yes' | 'no'>('unknown');
    useEffect(() => {
        if (!token || !isAuthenticated || !_hasHydrated) return;
        let cancelled = false;
        cardStudioApi.getDesign(token).then(() => !cancelled && setOwnerCard('yes')).catch(() => !cancelled && setOwnerCard('no'));
        return () => { cancelled = true; };
    }, [token, isAuthenticated, _hasHydrated]);

    // Mobile preview drawer toggle
    const [showMobilePreview, setShowMobilePreview] = useState(false);

    // Classic template accent colour ('' = default). Other templates have their own colours later.
    const [accent, setAccent] = useState('');
    const [savedAccent, setSavedAccent] = useState('');
    const [isClassic, setIsClassic] = useState(true);

    // Form fields (all optional!)
    const [name, setName] = useState('');
    const [role, setRole] = useState('');
    const [mobileNumber, setMobileNumber] = useState('');
    const [email, setEmail] = useState('');
    const [website, setWebsite] = useState('');
    const [instagram, setInstagram] = useState('');
    const [location, setLocation] = useState('');

    // Photo file & preview
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Pre-fill user data if available
    useEffect(() => {
        if (user) {
            if (!name && user.name) setName(user.name);
            if (!mobileNumber && user.mobile_number) setMobileNumber(user.mobile_number);
            if (!email && user.email) setEmail(user.email);
            if (!location && user.place) setLocation(user.place);
        }
    }, [user]);

    // Check if card profile already exists for this token (for editing)
    useEffect(() => {
        if (!token) return;

        const checkExisting = async () => {
            try {
                setIsFetchingExisting(true);
                const res = await api.get(`/card/public/${token}`);
                const data = res.data?.data;
                if (data?.profile) {
                    const p = data.profile;
                    setIsEditing(true);
                    setIsClassic((data.template_key ?? 'classic') === 'classic');
                    setAccent(data.design?.theme?.accent ?? '');
                    setSavedAccent(data.design?.theme?.accent ?? '');
                    if (p.name) setName(p.name);
                    if (p.role) setRole(p.role);
                    if (p.mobile_number) setMobileNumber(p.mobile_number);
                    if (p.email) setEmail(p.email);
                    if (p.website) setWebsite(p.website);
                    if (p.instagram) setInstagram(p.instagram);
                    if (p.location) setLocation(p.location);
                    if (p.photo_url) setPhotoPreview(p.photo_url);
                }
            } catch {
                // Not yet created, initial scan setup
            } finally {
                setIsFetchingExisting(false);
            }
        };

        checkExisting();
    }, [token]);

    const handleGoogleSuccess = async (credentialResponse: any) => {
        if (!isValidAccent(accent)) {
            setApiError('Use a card colour like #5B2FD0, or choose a preset.');
            return;
        }

        setIsLoading(true);
        setApiError(null);
        try {
            const res = await api.post('/consumer/auth/google', {
                credential: credentialResponse.credential,
            });
            const userData = res.data?.data?.user || res.data?.user;
            const userToken = res.data?.data?.token || res.data?.token;
            login(userData, userToken);
            if (userData) {
                if (!name && userData.name) setName(userData.name);
                if (!mobileNumber && userData.mobile_number) setMobileNumber(userData.mobile_number);
                if (!email && userData.email) setEmail(userData.email);
                if (!location && userData.place) setLocation(userData.place);
            }
        } catch (err: any) {
            setApiError(err.response?.data?.message || 'Failed to authenticate with Google');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDevLogin = async () => {
        setIsLoading(true);
        setApiError(null);
        try {
            const res = await api.post('/consumer/auth/google', {
                credential: JSON.stringify({
                    sub: 'test-card-owner-id',
                    email: 'testowner@mochingo.com',
                    name: 'Mochingo Tester',
                    picture: '',
                }),
            });
            const userData = res.data?.data?.user || res.data?.user;
            const userToken = res.data?.data?.token || res.data?.token;
            login(userData, userToken);
            if (userData) {
                if (!name && userData.name) setName(userData.name);
                if (!email && userData.email) setEmail(userData.email);
            }
        } catch (err: any) {
            setApiError(err.response?.data?.message || 'Test login failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            // Show a quick preview from original first
            const reader = new FileReader();
            reader.onloadend = () => setPhotoPreview(reader.result as string);
            reader.readAsDataURL(file);
            // Compress for upload
            try {
                const compressed = await compressImageToBlob(file);
                setPhotoFile(new File([compressed], 'photo.jpg', { type: 'image/jpeg' }));
            } catch {
                setPhotoFile(file); // fallback to original
            }
        }
    };

    const removePhoto = () => {
        setPhotoFile(null);
        setPhotoPreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setApiError(null);

        if (!token) {
            setApiError('Missing QR token');
            return;
        }

        setIsLoading(true);

        try {
            const formData = new FormData();
            formData.append('token', token);
            if (name.trim()) formData.append('name', name.trim());
            if (role.trim()) formData.append('role', role.trim());
            if (mobileNumber.trim()) formData.append('mobile_number', mobileNumber.trim());
            if (email.trim()) formData.append('email', email.trim());
            if (website.trim()) formData.append('website', website.trim());
            if (instagram.trim()) formData.append('instagram', instagram.trim());
            if (location.trim()) formData.append('location', location.trim());

            if (photoFile) {
                formData.append('photo', photoFile);
            } else if (photoPreview && !photoFile) {
                formData.append('photo_url', photoPreview);
            }

            await api.post('/card/setup', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${useConsumerAuthStore.getState().token}`,
                },
            });

            // The colour is saved on its own, after the card itself, through the design endpoint.
            if (isClassic && accent !== savedAccent) {
                try {
                    await cardStudioApi.saveDesign(token, { theme: { accent } });
                    setSavedAccent(accent);
                } catch (colourErr) {
                    setApiError(`Your card was saved, but the colour was not: ${cardApiError(colourErr)}`);
                    return;
                }
            }

            setSuccess(true);
        } catch (err: any) {
            setApiError(err.response?.data?.message || 'Failed to save digital card profile');
        } finally {
            setIsLoading(false);
        }
    };

    if (!_hasHydrated || isFetchingExisting) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center font-sans">
                <Loader2 size={32} className="animate-spin text-[#111111] mb-3" />
                <span className="text-xs font-bold uppercase tracking-widest text-[#8E877F]">
                    Loading Card Setup…
                </span>
            </div>
        );
    }

    if (!token) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4 font-sans text-center">
                <div className="w-full max-w-md bg-white border border-[#E8E1D8] rounded-[32px] p-8 shadow-xl">
                    <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-100">
                        <AlertCircle size={30} />
                    </div>
                    <h2 className="text-2xl font-black text-[#111111] mb-2">Invalid QR Token</h2>
                    <p className="text-sm text-[#7A746E] mb-6">
                        This link is missing a valid card token. Please re-scan your physical Mochingo Card QR.
                    </p>
                    <button
                        onClick={() => router.push('/')}
                        className="w-full h-12 bg-[#111111] text-[#FAF6F0] rounded-xl font-bold text-sm"
                    >
                        Go Home
                    </button>
                </div>
            </div>
        );
    }

    // ── SUCCESS ACTIVATION SCREEN ─────────────────────────────────────────────
    if (success) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-6 font-sans text-center">
                <div className="w-full max-w-md bg-white border border-[#E8E1D8] rounded-[36px] p-8 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                    <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-emerald-100 ring-8 ring-emerald-500/5">
                        <CheckCircle2 size={44} />
                    </div>
                    <h2 className="text-2xl sm:text-[26px] font-black text-[#111111] tracking-tight mb-2">
                        {isEditing ? 'Card Updated!' : 'Digital Card Activated!'}
                    </h2>
                    <p className="text-sm text-[#7A746E] leading-relaxed mb-6 max-w-sm mx-auto">
                        Your Mochingo Digital Profile is now live with an active 365-day yearly subscription.
                        Anyone scanning or tapping your card will instantly see your profile.
                    </p>

                    <div className="bg-[#FAF6F0] border border-[#E8E1D8] rounded-2xl p-4 mb-8 text-left">
                        <div className="flex items-center justify-between text-xs font-bold text-[#8E877F] uppercase tracking-wider mb-1">
                            <span>Plan Status</span>
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                                365 Days Active
                            </span>
                        </div>
                        <p className="text-sm font-bold text-[#111111]">Yearly Subscription Activated</p>
                    </div>

                    <div className="space-y-3">
                        <button
                            onClick={() => router.push(`/card/${token}`)}
                            className="w-full h-14 bg-[#111111] hover:bg-black text-[#FAF6F0] rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition-all shadow-lg shadow-black/15 active:scale-[0.98]"
                        >
                            <span>View Live Card Profile</span>
                            <ArrowRight size={18} />
                        </button>

                        <button
                            onClick={() => { setSuccess(false); setOwnerCard('yes'); }}
                            className="w-full h-12 bg-[#5B2FD0] hover:bg-[#4B22B5] text-white rounded-2xl font-bold text-sm transition-colors"
                        >
                            Customise Template and Colours
                        </button>

                        <button
                            onClick={() => router.push('/profile')}
                            className="w-full h-12 bg-transparent hover:bg-black/5 text-[#111111] border border-[#D8D0C5] rounded-2xl font-bold text-sm transition-colors"
                        >
                            Go to My Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── AUTHENTICATION GATE ───────────────────────────────────────────────────
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4 font-sans text-[#111111]">
                <div className="w-full max-w-[440px] bg-white border border-[#E8E1D8] rounded-[36px] p-7 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.06)] text-center">
                    <div className="w-16 h-16 bg-[#F6ECE2] rounded-2xl flex items-center justify-center mx-auto mb-5 border border-[#E8DACB] text-[#2C2723]">
                        <LogIn size={28} />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF6F0] border border-[#E8E1D8] text-[#8E877F] text-[11px] font-extrabold uppercase tracking-wider mb-3">
                        <Sparkles size={12} className="text-[#111111]" />
                        Mochingo Card Setup
                    </div>
                    <h1 className="text-2xl font-black text-[#111111] tracking-tight mb-2">
                        Connect Your Account
                    </h1>
                    <p className="text-sm text-[#7A746E] leading-relaxed mb-8 max-w-[300px] mx-auto">
                        Sign in to claim and link your physical Mochingo Digital Card to your account.
                    </p>

                    <div className="flex flex-col items-center justify-center bg-[#FAF6F0] p-4 rounded-2xl border border-[#E8E1D8] gap-3">
                        <GoogleLogin
                            onSuccess={handleGoogleSuccess}
                            onError={() => setApiError('Google Login Failed')}
                            useOneTap
                            shape="pill"
                            theme="outline"
                            size="large"
                            width="280"
                        />
                        <button
                            type="button"
                            onClick={handleDevLogin}
                            disabled={isLoading}
                            className="text-[12px] font-semibold text-[#8E877F] hover:text-[#111111] transition-colors cursor-pointer py-1"
                        >
                            Or 1-Click Demo / Test Sign-In
                        </button>
                    </div>

                    {apiError && (
                        <div className="mt-4 p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100 flex items-center justify-center gap-1.5">
                            <AlertCircle size={14} /> {apiError}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (ownerCard === 'unknown') {
        return (
            <div className="min-h-screen bg-[#F1F0F8] flex items-center justify-center"><Loader2 size={30} className="animate-spin text-[#5B2FD0]" aria-label="Loading your card" /></div>
        );
    }
    if (ownerCard === 'yes') return <CardEditor token={token} />;

    // ── MAIN FORM & LIVE PREVIEW ──────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#FAF6F0] text-[#111111] font-sans selection:bg-[#111111] selection:text-[#FAF6F0] p-4 sm:p-8 lg:p-12 flex justify-center items-start">
            
            <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-10 items-start justify-center">
                
                {/* ── LEFT COLUMN: DATA ENTRY FORM ── */}
                <div className="w-full lg:max-w-[540px] shrink-0">
                    
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-2">
                            <div className="inline-flex items-center gap-2 bg-white border border-[#E8E1D8] px-3.5 py-1.5 rounded-full shadow-2xs">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-xs font-extrabold uppercase tracking-wider text-[#8E877F]">
                                    Yearly Subscription (365 Days)
                                </span>
                            </div>

                            {/* Mobile preview toggle button */}
                            <button
                                type="button"
                                onClick={() => setShowMobilePreview(!showMobilePreview)}
                                className="lg:hidden flex items-center gap-1.5 bg-[#111111] text-[#FAF6F0] px-3.5 py-1.5 rounded-full text-xs font-bold shadow-sm"
                            >
                                <Eye size={13} />
                                {showMobilePreview ? 'Hide Preview' : 'Live Preview'}
                            </button>
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-black text-[#111111] tracking-tight">
                            {isEditing ? 'Edit Your Card' : 'Setup Your Digital Card'}
                        </h1>
                        <p className="text-[14.5px] text-[#7A746E] mt-1.5 font-medium leading-relaxed">
                            Fill in whatever information you want to share. All fields are completely optional!
                        </p>
                    </div>

                    {isEditing && token && (
                        <div className="mb-6">
                            <TemplateGallery cardToken={token} />
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        {/* PHOTO UPLOAD CARD */}
                        <div className="bg-white rounded-3xl p-6 border border-[#E8E1D8] shadow-xs">
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#8E877F] mb-4">
                                Profile Photo (Optional)
                            </label>

                            <div className="flex items-center gap-6">
                                <div className="relative group">
                                    <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-b from-[#F3E6D7] to-[#E5D5C4] border border-[#E0D2C2] shadow-sm flex items-center justify-center overflow-hidden">
                                        {photoPreview ? (
                                            <img
                                                src={photoPreview}
                                                alt="Preview"
                                                className="w-full h-full rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full rounded-full bg-[#EFE7DC] flex flex-col items-center justify-center text-[#7A746E]">
                                                <Camera size={24} />
                                                <span className="text-[10px] font-bold mt-1">Add Photo</span>
                                            </div>
                                        )}
                                    </div>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handlePhotoChange}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="h-10 px-4 rounded-xl bg-[#FAF6F0] hover:bg-[#F2ECE1] border border-[#E8E1D8] text-xs font-bold text-[#111111] transition-colors"
                                    >
                                        {photoPreview ? 'Change Photo' : 'Upload Photo'}
                                    </button>

                                    {photoPreview && (
                                        <button
                                            type="button"
                                            onClick={removePhoto}
                                            className="block text-xs font-semibold text-red-500 hover:text-red-700"
                                        >
                                            Remove
                                        </button>
                                    )}

                                    <p className="text-[11.5px] text-[#A8A096]">
                                        Square JPG or PNG, max 5MB.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* BASIC DETAILS (NAME & ROLE) */}
                        <div className="bg-white rounded-3xl p-6 border border-[#E8E1D8] shadow-xs space-y-4">
                            <h3 className="font-bold text-base text-[#111111]">Name & Role</h3>

                            {/* Full Name */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Muhammed Shadin"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>

                            {/* Role / Job Title */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5">
                                    Role / Title
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Technical Engineer, Managing Director"
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>
                        </div>

                        {/* CONTACT INFORMATION */}
                        <div className="bg-white rounded-3xl p-6 border border-[#E8E1D8] shadow-xs space-y-4">
                            <h3 className="font-bold text-base text-[#111111]">Contact & Links</h3>

                            {/* Mobile Number */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5 flex items-center gap-1.5">
                                    <Phone size={13} /> Mobile Number
                                </label>
                                <input
                                    type="tel"
                                    placeholder="e.g. +971 565376799"
                                    value={mobileNumber}
                                    onChange={(e) => setMobileNumber(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>

                            {/* Email */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5 flex items-center gap-1.5">
                                    <Mail size={13} /> Email Address
                                </label>
                                <input
                                    type="email"
                                    placeholder="e.g. shadin@infomeuae.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>

                            {/* Website */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5 flex items-center gap-1.5">
                                    <Globe size={13} /> Website
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. www.infomeuae.com or https://example.com"
                                    value={website}
                                    onChange={(e) => setWebsite(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>

                            {/* Instagram */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5 flex items-center gap-1.5">
                                    <IconInstagram size={13} /> Instagram
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. @shadin or username"
                                    value={instagram}
                                    onChange={(e) => setInstagram(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>

                            {/* Location / Address */}
                            <div>
                                <label className="block text-[11.5px] font-bold uppercase tracking-wider text-[#8E877F] mb-1.5 flex items-center gap-1.5">
                                    <MapPin size={13} /> Location / Place
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Burjuman, Dubai"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    className="w-full h-12 px-4 rounded-xl bg-[#FAF6F0] border border-[#E8E1D8] text-[14.5px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] transition-colors placeholder-[#A8A096]"
                                />
                            </div>
                        </div>

                        {isClassic && (
                            <div>
                                <label className="block text-[12px] font-bold uppercase tracking-wider text-[#8E877F] mb-2">Card colour</label>
                                <ClassicColourPicker value={accent} onChange={setAccent} />
                            </div>
                        )}

                        {/* Error Message */}
                        {apiError && (
                            <div className="p-4 bg-red-50 text-red-600 text-sm font-bold rounded-2xl border border-red-100 flex items-center gap-2">
                                <AlertCircle size={18} className="shrink-0" /> {apiError}
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full h-14 bg-[#111111] hover:bg-black text-[#FAF6F0] rounded-2xl font-bold text-[15px] transition-all transform active:scale-[0.98] shadow-xl shadow-black/15 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {isLoading ? (
                                <Loader2 size={20} className="animate-spin" />
                            ) : isEditing ? (
                                'Save Changes'
                            ) : (
                                'Activate Digital Card (1 Year Plan) →'
                            )}
                        </button>
                    </form>
                </div>

                {/* ── RIGHT COLUMN: STICKY PHONE MOCKUP (LIVE PREVIEW) ── */}
                <div
                    className={`w-full lg:max-w-[390px] shrink-0 lg:sticky lg:top-8 ${
                        showMobilePreview ? 'block' : 'hidden lg:block'
                    }`}
                >
                    <div className="mb-3 flex items-center justify-between">
                        <div>
                            <h3 className="font-extrabold text-base text-[#111111]">Live Card Preview</h3>
                            <p className="text-xs text-[#7A746E]">Realtime preview of your digital card.</p>
                        </div>
                        {showMobilePreview && (
                            <button
                                onClick={() => setShowMobilePreview(false)}
                                className="lg:hidden p-1.5 rounded-full bg-black/5 text-black"
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    {/* Phone Frame */}
                    <div className="w-full max-w-[360px] mx-auto bg-[#FAF6F0] rounded-[48px] border-[10px] border-[#1C1917] shadow-2xl p-5 overflow-hidden flex flex-col justify-between min-h-[660px]">
                        
                        {/* Dynamic Island / Notch */}
                        <div className="w-24 h-4 bg-[#1C1917] rounded-full mx-auto mb-6 shrink-0" />

                        {/* Phone Content (Matching Reference 2) */}
                        <div className="flex-1 flex flex-col items-center justify-between">
                            
                            {/* Brand Header */}
                            <div className="text-center w-full">
                                <h4 className="text-[20px] font-black tracking-tight leading-none text-[#111111]">
                                    mochingo.
                                </h4>
                                <p className="text-[8.5px] font-bold tracking-[0.22em] uppercase text-[#8E877F] mt-1">
                                    DIGITAL PROFILE
                                </p>
                                <div className="w-8 h-[1.5px] bg-[#D8D0C5] rounded-full mx-auto mt-1.5 mb-4" />
                            </div>

                            {/* Profile Photo */}
                            <div className="w-28 h-28 rounded-full p-1 bg-gradient-to-b from-[#F3E6D7] to-[#E5D5C4] border border-[#E0D2C2] shadow-sm flex items-center justify-center shrink-0 mb-3">
                                {photoPreview ? (
                                    <img
                                        src={photoPreview}
                                        alt="Preview"
                                        className="w-full h-full rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full rounded-full bg-[#EFE7DC] flex items-center justify-center text-[#7A746E] text-2xl font-black">
                                        {name ? name.charAt(0).toUpperCase() : 'M'}
                                    </div>
                                )}
                            </div>

                            {/* Name & Role */}
                            <div className="text-center w-full mb-4">
                                <h3 className="text-[19px] font-black text-[#111111] leading-tight">
                                    {name || 'Your Full Name'}
                                </h3>
                                <p className="text-[12px] font-medium text-[#7A746E] mt-0.5">
                                    {role || 'Role / Profession'}
                                </p>
                            </div>

                            {/* Pill List Items */}
                            <div className="w-full space-y-2 mb-4">
                                {mobileNumber && (
                                    <div className="w-full bg-[#FCFAF7] border border-[#E8E1D8] rounded-[18px] py-2 px-3 flex items-center justify-between gap-2 shadow-2xs">
                                        <div className="w-7 h-7 rounded-full bg-[#F5ECE3] flex items-center justify-center text-[#2B2724] shrink-0">
                                            <Phone size={13} />
                                        </div>
                                        <span className="flex-1 text-[12px] font-semibold text-[#1C1917] truncate text-left">
                                            {mobileNumber}
                                        </span>
                                        <ChevronRight size={14} className="text-[#A8A096] shrink-0" />
                                    </div>
                                )}

                                {email && (
                                    <div className="w-full bg-[#FCFAF7] border border-[#E8E1D8] rounded-[18px] py-2 px-3 flex items-center justify-between gap-2 shadow-2xs">
                                        <div className="w-7 h-7 rounded-full bg-[#F5ECE3] flex items-center justify-center text-[#2B2724] shrink-0">
                                            <Mail size={13} />
                                        </div>
                                        <span className="flex-1 text-[12px] font-semibold text-[#1C1917] truncate text-left">
                                            {email}
                                        </span>
                                        <ChevronRight size={14} className="text-[#A8A096] shrink-0" />
                                    </div>
                                )}

                                {website && (
                                    <div className="w-full bg-[#FCFAF7] border border-[#E8E1D8] rounded-[18px] py-2 px-3 flex items-center justify-between gap-2 shadow-2xs">
                                        <div className="w-7 h-7 rounded-full bg-[#F5ECE3] flex items-center justify-center text-[#2B2724] shrink-0">
                                            <Globe size={13} />
                                        </div>
                                        <span className="flex-1 text-[12px] font-semibold text-[#1C1917] truncate text-left">
                                            {website}
                                        </span>
                                        <ChevronRight size={14} className="text-[#A8A096] shrink-0" />
                                    </div>
                                )}

                                {location && (
                                    <div className="w-full bg-[#FCFAF7] border border-[#E8E1D8] rounded-[18px] py-2 px-3 flex items-center justify-between gap-2 shadow-2xs">
                                        <div className="w-7 h-7 rounded-full bg-[#F5ECE3] flex items-center justify-center text-[#2B2724] shrink-0">
                                            <MapPin size={13} />
                                        </div>
                                        <span className="flex-1 text-[12px] font-semibold text-[#1C1917] truncate text-left">
                                            {location}
                                        </span>
                                        <ChevronRight size={14} className="text-[#A8A096] shrink-0" />
                                    </div>
                                )}

                                {instagram && (
                                    <div className="w-full bg-[#FCFAF7] border border-[#E8E1D8] rounded-[18px] py-2 px-3 flex items-center justify-between gap-2 shadow-2xs">
                                        <div className="w-7 h-7 rounded-full bg-[#F5ECE3] flex items-center justify-center text-[#2B2724] shrink-0">
                                            <IconInstagram size={13} />
                                        </div>
                                        <span className="flex-1 text-[12px] font-semibold text-[#1C1917] truncate text-left">
                                            {instagram.startsWith('@') ? instagram : `@${instagram}`}
                                        </span>
                                        <ChevronRight size={14} className="text-[#A8A096] shrink-0" />
                                    </div>
                                )}

                                {!mobileNumber && !email && !website && !location && !instagram && (
                                    <div className="text-center py-6 text-xs text-[#A8A096] border border-dashed border-[#DCD3C7] rounded-2xl">
                                        Type info on the left to see buttons appear here
                                    </div>
                                )}
                            </div>

                            {/* Buttons */}
                            <div className="w-full space-y-2 mt-auto">
                                <div className="w-full h-10 rounded-full border border-[#DCD3C7] bg-[#FAF5EE] text-[#1C1917] font-bold text-[11px] tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-2xs">
                                    <Share2 size={13} />
                                    SHARE CARD
                                </div>

                                <div className="w-full h-11 rounded-full bg-[#111111] text-[#FAF5EE] font-bold text-[12.5px] flex items-center justify-center gap-1.5 shadow-md">
                                    <UserPlus size={14} />
                                    Save Contact
                                </div>
                            </div>
                        </div>

                        {/* Bottom Footer */}
                        <div className="text-center mt-3 shrink-0">
                            <span className="text-[8.5px] font-bold tracking-[0.2em] uppercase text-[#B0A79C]">
                                POWERED BY MOCHINGO.
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
