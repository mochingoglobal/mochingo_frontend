'use client';

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

/** Where a showcase element leads: a real page address on the public site, or a callback inside the editor's preview. */
export type Go = { href?: string; onClick?: () => void };

/** A link on the public site (client-side navigation, crawlable) or a button in the editor preview. */
export function Nav({ go, className, style, children, label }: { go: Go; className?: string; style?: CSSProperties; children: ReactNode; label?: string }) {
    if (go.href) return <Link href={go.href} className={className} style={style} aria-label={label}>{children}</Link>;
    return <button type="button" onClick={go.onClick} className={`${className ?? ''} text-left cursor-pointer`} style={style} aria-label={label}>{children}</button>;
}
