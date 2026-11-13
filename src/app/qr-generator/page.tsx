import type { Metadata } from 'next';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import FreeQrGenerator from '@/components/qr-generator/FreeQrGenerator';

export const metadata: Metadata = {
    title: 'Free QR Code Generator',
    description:
        'Generate a custom QR code for any link, personalise its colours and style, and download it as PNG, JPEG or PDF. Free: just sign in with Google.',
};

export default function QrGeneratorPage() {
    return (
        <div className="bg-mochingo-warm-oat text-mochingo-rich-black selection:bg-mochingo-rich-black selection:text-mochingo-warm-oat font-sans">
            <SiteHeader />
            <main className="mx-auto max-w-7xl px-6 pb-24 pt-10 md:px-12 md:pb-32 md:pt-16">
                <div className="mg-fade-up mb-12 max-w-2xl md:mb-14">
                    <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-mochingo-rich-black/50">
                        Free QR Generator
                    </p>
                    <h1 className="text-4xl font-black leading-[1.02] tracking-tighter md:text-6xl">
                        Create Your QR.
                        <br />
                        It&apos;s Free.
                    </h1>
                    <p className="mt-5 text-base leading-relaxed text-mochingo-rich-black/65 md:text-lg">
                        Add your link, personalise the design and download your QR code in seconds. It&apos;s free: just sign in
                        with Google when you generate.
                    </p>
                </div>
                <FreeQrGenerator />
            </main>
            <SiteFooter />
        </div>
    );
}
