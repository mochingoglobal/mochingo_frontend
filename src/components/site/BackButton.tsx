'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
    /** Where to go when there is no earlier page of this site to return to (e.g. a shared or typed link). */
    fallback: string;
    /** Always go to `fallback`, for pages whose previous page would be a finished step such as payment. */
    fixed?: boolean;
    label?: string;
    className?: string;
}

/** "Back": returns to the previous page of this site when there is one. Uses the surrounding text colour. */
export default function BackButton({ fallback, fixed = false, label = 'Back', className }: Props) {
    const router = useRouter();
    return (
        <Link
            href={fallback}
            onClick={(e) => {
                if (fixed || e.metaKey || e.ctrlKey || e.shiftKey) return;
                // canGoBack only counts history entries of this site, so "Back" never leaves it.
                const history = (window as Window & { navigation?: { canGoBack?: boolean } }).navigation;
                if (history?.canGoBack) {
                    e.preventDefault();
                    router.back();
                }
            }}
            className={cn(
                'inline-flex h-11 items-center gap-2 rounded-full border border-current/25 pl-3.5 pr-5 text-sm font-semibold transition-colors hover:border-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current print:hidden',
                className
            )}
        >
            <ArrowLeft size={16} aria-hidden /> {label}
        </Link>
    );
}
