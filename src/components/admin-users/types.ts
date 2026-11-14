// Shared types + small helpers for the admin Users page and its detail sheet.

export interface AdminUser {
    id: string;
    name: string;
    email: string;
    mobile_number: string | null;
    place: string | null;
    business: string | null;
    profile_picture: string | null;
    qr_count: number;
    /** Free QR generator usage */
    free_qr_count: number;
    free_qr_last_generated_at: string | null;
    signed_in_via_free_qr: boolean;
    signup_source: string | null;
    created_at: string;
    updated_at: string;
}

export type UserFilter =
    | 'all'
    | 'free_qr'
    | 'free_qr_login'
    | 'free_qr_generated'
    | 'free_qr_idle'
    | 'no_free_qr'
    | 'has_qr';

export type UserSort =
    | 'newest'
    | 'oldest'
    | 'name_asc'
    | 'name_desc'
    | 'free_qr_desc'
    | 'free_qr_asc'
    | 'free_qr_recent';

export type JoinedRange = 'all' | 'today' | '7d' | '30d' | '90d';

export interface AdminUsersResponse {
    users: AdminUser[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    /** Totals for the filter chips, independent of search, date range and the active filter. */
    counts: Record<UserFilter, number>;
}

export interface FreeQrStats {
    total_generations: number;
    generations_today: number;
    generations_last_7_days: number;
    unique_users_generated: number;
    users_signed_in_via_free_qr: number;
}

export interface FreeQrGeneration {
    id: string;
    url: string;
    pattern: 'square' | 'dotted' | 'rounded' | 'fluid';
    foreground: string;
    background: string;
    error_level: string;
    size: number;
    margin: number;
    created_at: string;
}

export interface FreeQrListResponse {
    items: FreeQrGeneration[];
    page: number;
    limit: number;
    total: number;
}

export interface UserQR {
    id: string;
    token: string;
    label: string;
    batch_label: string | null;
    status: 'assigned' | 'unassigned' | 'disabled';
    manual_redirect_url: string | null;
    qr_url: string;
    assigned_at: string | null;
}

export interface UserDetailResponse {
    user: AdminUser;
    qrs: UserQR[];
    qr_count: number;
}

export const FILTER_OPTIONS: { value: UserFilter; label: string }[] = [
    { value: 'all', label: 'All users' },
    { value: 'free_qr', label: 'Free QR users' },
    { value: 'free_qr_login', label: 'Signed in via Free QR' },
    { value: 'free_qr_generated', label: 'Generated a QR' },
    { value: 'free_qr_idle', label: 'Signed in, no QR yet' },
    { value: 'no_free_qr', label: 'Never used Free QR' },
    { value: 'has_qr', label: 'Has QR codes' },
];

export const SORT_OPTIONS: { value: UserSort; label: string }[] = [
    { value: 'newest', label: 'Newest joined' },
    { value: 'oldest', label: 'Oldest joined' },
    { value: 'name_asc', label: 'Name A–Z' },
    { value: 'name_desc', label: 'Name Z–A' },
    { value: 'free_qr_desc', label: 'Most free QRs' },
    { value: 'free_qr_asc', label: 'Fewest free QRs' },
    { value: 'free_qr_recent', label: 'Recent free QR activity' },
];

export const JOINED_OPTIONS: { value: JoinedRange; label: string }[] = [
    { value: 'all', label: 'Any time' },
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
];

/** "3 min ago", "2 days ago", or a short date for anything older than a month. */
export const timeAgo = (iso?: string | null): string => {
    if (!iso) return '—';
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return '—';
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 45) return 'just now';
    const m = Math.round(s / 60);
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} hr ago`;
    const d = Math.round(h / 24);
    if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatDate = (iso?: string | null): string => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
