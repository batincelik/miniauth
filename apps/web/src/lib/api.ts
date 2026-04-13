const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface ApiErrorShape {
  success: false;
  error: { code: string; message: string; requestId: string; details?: unknown };
}

export async function apiFetch<T>(path: string, options: RequestInit & { accessToken?: string | null } = {}): Promise<T> {
  const { accessToken, ...init } = options;
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API}${path}`, { ...init, headers });
  const json = (await res.json()) as unknown;
  if (!res.ok) {
    const err = json as ApiErrorShape;
    const msg = err && typeof err === 'object' && 'error' in err ? err.error?.message : 'Request failed';
    throw new Error(msg ?? 'Request failed');
  }
  return json as T;
}

export function getStoredTokens(): { access: string | null; refresh: string | null } {
  if (typeof window === 'undefined') return { access: null, refresh: null };
  return {
    access: localStorage.getItem('accessToken'),
    refresh: localStorage.getItem('refreshToken'),
  };
}

export function setStoredTokens(access: string, refresh: string): void {
  localStorage.setItem('accessToken', access);
  localStorage.setItem('refreshToken', refresh);
}

export function clearStoredTokens(): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}
