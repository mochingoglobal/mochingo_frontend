import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    // Allow images from any domain for QR logos etc.
    // Public cards can expire or be revoked at any moment: browsers and CDNs must never keep a copy.
    async headers() {
        return [{ source: '/card/:token', headers: [{ key: 'Cache-Control', value: 'private, no-cache, no-store, max-age=0, must-revalidate' }] }];
    },
    images: {
        remotePatterns: [
            { protocol: 'http', hostname: 'localhost' },
            { protocol: 'https', hostname: '**' },
        ],
    },
};

export default nextConfig;
