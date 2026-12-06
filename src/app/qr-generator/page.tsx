import type { Metadata } from 'next';
import BackButton from '@/components/site/BackButton';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { PageBackdrop } from '@/components/site/HeroBackground';
import FreeQrGenerator from '@/components/qr-generator/FreeQrGenerator';

export const metadata: Metadata = {
    title: 'Free QR Code Generator',
    description:
        'Turn any link into a QR code, design it with your own colours, logo and frame, and download it as PNG, JPEG or PDF. Free: just sign in with Google.',
};

export default function QrGeneratorPage() {
    return (
        <div className="bg-mochingo-warm-oat text-mochingo-rich-black selection:bg-mochingo-rich-black selection:text-mochingo-warm-oat font-sans">
            <SiteHeader />
            {/* overflow-x-clip (not overflow-hidden): it trims the background pattern sideways without creating a scroll container, which would stop the sticky preview from sticking. */}
            <main className="relative isolate -mt-16 overflow-x-clip md:-mt-20">
                <PageBackdrop />
                <div className="mx-auto max-w-[1400px] px-5 pb-20 pt-28 sm:px-8 sm:pb-28 sm:pt-36 lg:px-10">
                    <BackButton fallback="/" className="mb-5" />
                    <div className="mg-fade-up mb-8 max-w-2xl sm:mb-10">
                        <h1
                            className="font-black leading-[1] tracking-tighter"
                            style={{ fontSize: 'clamp(36px, 8.5vw, 72px)' }}
                        >
                            Create your QR code
                        </h1>
                        <p className="mt-4 max-w-lg text-base leading-relaxed text-mochingo-rich-black/65 sm:text-lg">
                            Turn any link into a QR code you can scan in seconds. Design it, then download it.
                        </p>
                    </div>
                    <FreeQrGenerator />
                </div>
            </main>
            <SiteFooter />
        </div>
    );
}
