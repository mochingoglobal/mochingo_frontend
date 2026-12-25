import { BookOpen, Briefcase, Calendar, Globe, Link2, Mail, MapPin, Phone, ShoppingBag } from 'lucide-react';
import { IconInstagram, IconWhatsApp } from '@/components/BrandIcons';
import type { LinkIconName } from '@/types/card-design.types';

const Svg = ({ size, children, fill = false }: { size: number; children: React.ReactNode; fill?: boolean }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
    </svg>
);

/** The icon a customer can give a link. Brand marks are drawn here because the icon set has none. */
export default function LinkIcon({ name, size = 18 }: { name: LinkIconName | string; size?: number }) {
    switch (name) {
        case 'menu': return <BookOpen size={size} />;
        case 'map': return <MapPin size={size} />;
        case 'whatsapp': return <IconWhatsApp size={size} />;
        case 'phone': return <Phone size={size} />;
        case 'mail': return <Mail size={size} />;
        case 'instagram': return <IconInstagram size={size} />;
        case 'calendar': return <Calendar size={size} />;
        case 'briefcase': return <Briefcase size={size} />;
        case 'globe': return <Globe size={size} />;
        case 'shop': return <ShoppingBag size={size} />;
        case 'youtube':
            return <Svg size={size}><rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="m10 9 5 3-5 3z" fill="currentColor" /></Svg>;
        case 'spotify':
            return <Svg size={size}><circle cx="12" cy="12" r="9.5" /><path d="M7 9.5c3.5-1 7-.6 10 1M7.5 12.5c3-.8 6-.5 8.5 1M8 15.3c2.5-.6 5-.3 7 .8" /></Svg>;
        case 'facebook':
            return <Svg size={size}><path d="M14 8h2.5V4.5H14a3.5 3.5 0 0 0-3.5 3.5v2H8V13.5h2.5V21H14v-7.5h2.5l.5-3.5H14V8.5c0-.3.2-.5.5-.5" /></Svg>;
        case 'linkedin':
            return <Svg size={size}><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 10.5V16M8 7.8v.1M12 16v-5.5M12 12.5c0-1.4 1-2 2.2-2s2 .8 2 2.3V16" /></Svg>;
        case 'behance':
            return <span style={{ fontSize: size * 0.95, lineHeight: 1 }} className="font-extrabold tracking-tight" aria-hidden>Bē</span>;
        default: return <Link2 size={size} />;
    }
}
