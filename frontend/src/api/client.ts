import { getApiUrl, hasApiOverride } from '../config';
import type {
  HealthResponse,
  LoginResponse,
  ProfileResponse,
  QrMeResponse,
  RegisterResponse,
  TransferResponse,
  TransactionsResponse,
  WalletResponse,
} from './types';

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = 'UNKNOWN', status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  token?: string;
  adminToken?: string;
  timeoutMs?: number;
}

/**
 * Low-level fetch against the Giga Exchange API.
 * Understands both error shapes the backend uses:
 *   { success:false, error:{ code, message } }   (HTTPException handler)
 *   { detail:[{ loc, msg, type }] }              (FastAPI validation)
 */
export async function request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, adminToken, timeoutMs = 15000 } = options;
  const base = getApiUrl();
  const url = `${base}${path}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (adminToken) headers['X-Admin-Token'] = adminToken;

    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (networkError) {
      const aborted = networkError instanceof Error && networkError.name === 'AbortError';
      const source = hasApiOverride()
        ? 'a session URL set in Backend settings (press "Reset to .env" there; it is forgotten on reload anyway)'
        : 'the build default (check EXPO_PUBLIC_API_URL in .env)';
      throw new ApiError(
        aborted
          ? `Server at ${base} did not respond in time`
          : `Cannot reach the server at ${base} — this comes from ${source}. Prefer https://Alhumdulillah.tail8ec982.ts.net (works anywhere) over http://Alhumdulillah.tail8ec982.ts.net:8000 (only works on the Tailscale network).`,
        aborted ? 'TIMEOUT' : 'NETWORK'
      );
    }

    const text = await res.text();
    let json: any = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }

    if (!res.ok) {
      const errObj = json?.error;
      if (errObj && typeof errObj.message === 'string') {
        throw new ApiError(errObj.message, errObj.code || 'HTTP_ERROR', res.status);
      }
      if (Array.isArray(json?.detail)) {
        const first = json.detail[0];
        const field = Array.isArray(first?.loc) ? String(first.loc[first.loc.length - 1]) : '';
        const msg = String(first?.msg || 'Invalid request').replace(/^Value error,?\s*/i, '');
        throw new ApiError(field ? `${field}: ${msg}` : msg, 'VALIDATION', res.status);
      }
      throw new ApiError(`Request failed (HTTP ${res.status})`, `HTTP_${res.status}`, res.status);
    }

    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Human-friendly message for any thrown error. */
export function friendlyError(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return 'Something went wrong. Please try again.';
}

export const api = {
  health: () => request<HealthResponse>('/api/health', { timeoutMs: 6000 }),

  register: (phone_number: string, password: string, confirm_password: string) =>
    request<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: { phone_number, password, confirm_password },
    }),

  login: (phone_number: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { phone_number, password },
    }),

  logout: (token: string) =>
    request<{ success: boolean; message: string }>('/api/auth/logout', {
      method: 'POST',
      token,
    }),

  changePassword: (token: string, current_password: string, new_password: string) =>
    request<{ success: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      token,
      body: { current_password, new_password },
    }),

  me: (token: string) => request<ProfileResponse>('/api/users/me', { token }),

  wallet: (token: string) => request<WalletResponse>('/api/wallet', { token }),

  transactions: (token: string) => request<TransactionsResponse>('/api/transactions', { token }),

  transfer: (
    token: string,
    body: { recipient: string; amount: string; description?: string; idempotency_key?: string }
  ) => request<TransferResponse>('/api/transactions/transfer', { method: 'POST', token, body }),

  myQr: (token: string) => request<QrMeResponse>('/api/qr/me', { token }),

  resolveQr: (payload: string) =>
    request<{ success: boolean; message: string; user: { id: string; phone_number: string } }>(
      '/api/qr/resolve',
      { method: 'POST', body: { payload } }
    ),

  demoFund: (adminToken: string, user_id: string, amount: string) =>
    request<{ success: boolean; message: string; wallet: { balance_cents: number } }>(
      '/api/admin/demo-fund',
      { method: 'POST', adminToken, body: { user_id, amount } }
    ),
};
