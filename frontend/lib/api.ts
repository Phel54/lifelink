'use client';

/**
 * Thin API client. Reads the JWT from localStorage (TD-5 — documented debt:
 * no refresh rotation; 24 h expiry set server-side).
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'DONOR' | 'HOSPITAL' | 'ADMIN';
  region?: string;
  bloodType?: string;
  hospitalName?: string;
  verification?: string;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('lifelink_token');
}

export function getUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem('lifelink_user');
  return raw ? (JSON.parse(raw) as SessionUser) : null;
}

export function setSession(token: string, user: SessionUser) {
  window.localStorage.setItem('lifelink_token', token);
  window.localStorage.setItem('lifelink_user', JSON.stringify(user));
}

export function clearSession() {
  window.localStorage.removeItem('lifelink_token');
  window.localStorage.removeItem('lifelink_user');
}

export class ApiError extends Error {
  status: number;
  messages: string[];
  constructor(status: number, messages: string[]) {
    super(messages.join('; '));
    this.status = status;
    this.messages = messages;
  }
}

export async function api<T = any>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msgs = Array.isArray(data.message) ? data.message : [data.message ?? `Request failed (${res.status})`];
    if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/auth')) {
      clearSession();
      window.location.href = '/login';
    }
    throw new ApiError(res.status, msgs);
  }
  return data as T;
}

export const roleHome: Record<SessionUser['role'], string> = {
  DONOR: '/donor',
  HOSPITAL: '/hospital',
  ADMIN: '/admin',
};

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const REGIONS = [
  'Greater Accra', 'Ashanti', 'Western', 'Western North', 'Central', 'Eastern',
  'Volta', 'Oti', 'Northern', 'Savannah', 'North East', 'Upper East',
  'Upper West', 'Bono', 'Bono East', 'Ahafo',
];
