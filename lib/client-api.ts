/**
 * Client-side fetch helper for the dashboard forms/controls.
 * Mirrors the JSON envelope produced by the route handlers in app/api/*
 * ({ ok: true, data } | { ok: false, error: { message, status } }).
 */

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

interface Envelope<T> {
  ok?: boolean;
  data?: T;
  error?: { message?: string; status?: number };
}

export async function apiFetch<T>(url: string, init: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    const json = (await res.json().catch(() => null)) as Envelope<T> | null;
    if (res.ok && json && json.ok) {
      return { ok: true, data: json.data as T };
    }
    const message = json?.error?.message ?? `คำขอไม่สำเร็จ (HTTP ${res.status})`;
    return { ok: false, message };
  } catch {
    return { ok: false, message: "เครือข่ายขัดข้อง — กรุณาลองใหม่อีกครั้ง" };
  }
}

export function apiPost<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, { method: "POST", body: JSON.stringify(body) });
}

export function apiPatch<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, { method: "PATCH", body: JSON.stringify(body) });
}

export function apiDelete<T>(url: string): Promise<ApiResult<T>> {
  return apiFetch<T>(url, { method: "DELETE" });
}
