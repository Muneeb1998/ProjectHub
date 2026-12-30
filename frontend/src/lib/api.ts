export interface User {
  id: string;
  name: string;
  email: string;
  emailVerifiedAt: string | null;
  firstName: string | null;
  lastName: string | null;
  language: 'de' | 'en';
  theme: 'system' | 'light' | 'dark';
}
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly fields: Record<string, string> = {},
    public readonly requestId?: string,
  ) {
    super(code);
  }
}

export function getApiErrorCode(error: unknown): string {
  return error instanceof ApiError ? error.code : 'networkError';
}

let csrfToken = '';
const publicAuthEndpoints = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
  '/api/auth/verify-email',
]);

export async function refreshCsrf(): Promise<void> {
  const res = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!res.ok) throw new ApiError(res.status, res.status === 429 ? 'rateLimit' : 'networkError');
  csrfToken = (await res.json()).csrfToken;
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return request<T>(`/api/auth/${path}`, method, body);
}

export async function apiRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return request<T>(`/api/${path}`, method, body);
}

async function request<T>(url: string, method: string, body?: unknown): Promise<T> {
  if (method !== 'GET' && !csrfToken) await refreshCsrf();
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(method !== 'GET' ? { 'x-csrf-token': csrfToken } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError(0, 'networkError');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 403 && data.message === 'auth.csrf') await refreshCsrf();
    if (res.status === 401 && !publicAuthEndpoints.has(url.split('?')[0])) {
      window.dispatchEvent(new Event('projecthub:session-expired'));
    }
    const responseCode = typeof data.message === 'string' ? data.message : '';
    const isGenericHttpMessage =
      !responseCode ||
      responseCode === 'Unauthorized' ||
      responseCode === 'Forbidden' ||
      responseCode === 'Internal Server Error';
    const code =
      res.status === 429
        ? 'rateLimit'
        : !isGenericHttpMessage
          ? responseCode
          : res.status === 401
            ? 'auth.sessionExpired'
            : res.status === 403
              ? 'permission.denied'
              : res.status >= 500
                ? 'errors.internal'
                : 'genericError';
    throw new ApiError(res.status, code, data.errors, data.requestId);
  }
  if (data.csrfToken) csrfToken = data.csrfToken;
  return data as T;
}
