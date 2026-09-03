/**
 * Formatting helpers (THB currency, dates, Thai national id masking).
 *
 * All rendering happens in server components, so these run on the server only
 * which avoids hydration mismatches between server and client timezones.
 * Dates are treated as UTC because the in-memory seed builds clinic-local
 * times as UTC instants (documented in docs/ARCHITECTURE.md).
 */

/** Thai VAT rate applied to every invoice (7%). Shared by server + client. */
export const THAI_VAT_RATE = 0.07;

const thb = (decimals: number) =>
  new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });

export function formatTHB(amount: number, decimals = 0): string {
  return thb(decimals).format(amount);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

/** Age in whole years (used for the patient table). */
export function calcAge(dateOfBirth: string, now = new Date()): number {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age;
}

/**
 * PDPA data minimisation: mask a Thai national id, keeping only the first
 * digit and the last two digits (X-XXXX-XXXXX-XX-X -> 3••••••••••78).
 */
export function maskThaiId(thaiId?: string): string {
  if (!thaiId) return "—";
  const kept = `${thaiId.slice(0, 1)}${thaiId.slice(-2)}`;
  return `${kept[0]}-${"•".repeat(4)}-${"•".repeat(5)}-${kept.slice(1, 3)}-${kept.slice(-1)}`;
}

/** ISO date (YYYY-MM-DD) for "today" in clinic time (UTC). */
export function todayIsoDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}
