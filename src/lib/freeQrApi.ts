/**
 * API calls for the free QR generator's sign-in + usage tracking.
 * - Sign-in reuses the existing consumer Google login, tagged with `source: 'free_qr'` so the
 *   backend can count how many people signed in through this tool.
 * - Every press of "Generate QR" is recorded (URL + timestamp + chosen options).
 */
import { isAxiosError } from 'axios';
import api from '@/lib/api';
import type { ConsumerUser } from '@/store/consumerAuthStore';
import type { QrErrorLevel, RecordedPattern } from '@/lib/freeQr';

export const FREE_QR_LOGIN_SOURCE = 'free_qr';

export async function googleLoginForFreeQr(credential: string): Promise<{ user: ConsumerUser; token: string }> {
    const res = await api.post('/consumer/auth/google', { credential, source: FREE_QR_LOGIN_SOURCE });
    return res.data.data as { user: ConsumerUser; token: string };
}

export interface FreeQrGenerationPayload {
    url: string;
    pattern: RecordedPattern;
    foreground: string;
    background: string;
    error_level: QrErrorLevel;
    size: number;
    margin: number;
}

export async function recordFreeQrGeneration(
    token: string,
    payload: FreeQrGenerationPayload,
): Promise<{ id: string; user_generation_count: number }> {
    const res = await api.post('/consumer/free-qr/generations', payload, {
        headers: { Authorization: `Bearer ${token}` },
    });
    return res.data.data as { id: string; user_generation_count: number };
}

/** HTTP status of a failed request, or null for network errors / non-HTTP errors. */
export const httpStatus = (err: unknown): number | null =>
    isAxiosError(err) && err.response ? err.response.status : null;

/** A message that is safe to show to the user. */
export const friendlyError = (err: unknown, fallback: string): string => {
    if (isAxiosError(err)) {
        const msg = err.response?.data?.message;
        if (err.response && err.response.status < 500 && typeof msg === 'string') return msg;
        if (!err.response) return 'We could not reach the server. Check your connection and try again.';
    }
    return fallback;
};
