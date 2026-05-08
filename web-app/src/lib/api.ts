const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api/v1';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('gym_token');
}

export function setToken(t: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('gym_token', t);
}

export function clearToken() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('gym_token');
  localStorage.removeItem('gym_user');
}

export function getUser() {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(localStorage.getItem('gym_user') || 'null');
  } catch {
    return null;
  }
}

export function setUser(u: any) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('gym_user', JSON.stringify(u));
}

export function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  } as Record<string, string>;
}

export async function apiFetch(path: string, opts: RequestInit = {}) {
  const url = API + path;
  const res = await fetch(url, {
    ...opts,
    headers: {
      ...(opts.headers as Record<string, string> | undefined || {}),
      ...authHeaders(),
    },
  });

  if (res.status === 401) {
    clearToken();
    try {
      if (typeof window !== 'undefined') window.location.href = '/auth/login';
    } catch {}
    return null;
  }

  return res;
}

export default apiFetch;
