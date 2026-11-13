'use client';

import type { ReactNode } from 'react';

/** In-page anchor that scrolls smoothly. Falls back to a normal #hash jump without JS. */
export default function ScrollLink({
    targetId,
    className,
    children,
}: {
    targetId: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <a
            href={`#${targetId}`}
            className={className}
            onClick={(e) => {
                const el = document.getElementById(targetId);
                if (!el) return;
                e.preventDefault();
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                history.replaceState(null, '', `#${targetId}`);
            }}
        >
            {children}
        </a>
    );
}
