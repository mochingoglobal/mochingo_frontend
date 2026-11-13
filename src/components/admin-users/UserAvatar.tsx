import type { AdminUser } from './types';

/** Round avatar: profile photo when there is one, otherwise an initial on a contrasting disc. */
export default function UserAvatar({
    user,
    size = 40,
    tone = 'dark',
}: {
    user: Pick<AdminUser, 'name' | 'profile_picture'>;
    size?: number;
    /** 'dark' = for black surfaces (off-white disc, black initial); 'light' = for off-white surfaces. */
    tone?: 'dark' | 'light';
}) {
    const style = { width: size, height: size };
    if (user.profile_picture) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={user.profile_picture}
                alt=""
                referrerPolicy="no-referrer"
                style={style}
                className={`shrink-0 rounded-full object-cover ring-1 ${tone === 'dark' ? 'ring-white/20' : 'ring-black/10'}`}
            />
        );
    }
    return (
        <span
            aria-hidden
            style={{ ...style, fontSize: size * 0.4 }}
            className={`flex shrink-0 items-center justify-center rounded-full font-bold ${
                tone === 'dark' ? 'bg-mochingo-warm-oat text-mochingo-rich-black' : 'bg-mochingo-rich-black text-mochingo-warm-oat'
            }`}
        >
            {user.name?.trim()?.[0]?.toUpperCase() || '?'}
        </span>
    );
}
