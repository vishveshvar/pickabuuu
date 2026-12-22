// Separate API client for the vendor portal. It uses its OWN token key so it
// never collides with (or gets cleared by) the normal user AuthProvider.
import { BASE_URL } from "./api";
const KEY = "pickabuuu_vendor_token";

export const vendorSession = {
  get: () => localStorage.getItem(KEY),
  set: (t: string) => localStorage.setItem(KEY, t),
  clear: () => localStorage.removeItem(KEY),
  isActive: () => !!localStorage.getItem(KEY),
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = localStorage.getItem(KEY);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()).data as T;
}

export const vapi = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
};
