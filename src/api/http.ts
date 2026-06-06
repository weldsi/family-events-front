import { API_URL } from '@/config/env';
import { parseApiError } from '@/api/parse-api-error';
import { useAuthStore } from '@/stores/auth-store';

export async function refreshSession(): Promise<boolean> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) {
    useAuthStore.getState().clear();
    return false;
  }

  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    useAuthStore.getState().clear();
    return false;
  }

  const data = (await res.json()) as { accessToken: string; refreshToken: string };
  useAuthStore.getState().updateTokens(data.accessToken, data.refreshToken);
  return true;
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  attempt = 0,
): Promise<Response> {
  const url = `${API_URL}${path}`;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(url, { ...init, headers });

  if (res.status === 401 && attempt === 0 && !path.startsWith('/auth/refresh')) {
    const ok = await refreshSession();
    if (ok) return apiFetch(path, init, 1);
  }

  return res;
}

/** No Authorization header — for public endpoints (e.g. RSVP). */
export async function apiPublicJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_URL}${path}`;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...init, headers });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw parseApiError(res.status, body);
  }
  return body as T;
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw parseApiError(res.status, body);
  }
  return body as T;
}

export async function apiVoid(path: string, init: RequestInit = {}): Promise<void> {
  const res = await apiFetch(path, init);
  if (!res.ok) {
    const text = await res.text();
    const body = text ? JSON.parse(text) : null;
    throw parseApiError(res.status, body);
  }
}

export async function apiJsonFromResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw parseApiError(res.status, body);
  }
  return body as T;
}

export async function apiUploadAvatar(file: File): Promise<{ avatarUrl: string }> {
  const form = new FormData();
  form.append('file', file);
  const res = await apiFetch('/users/me/avatar', { method: 'POST', body: form });
  return apiJsonFromResponse<{ avatarUrl: string }>(res);
}
