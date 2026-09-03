/**
 * Shared Tailwind control styling. Plain module (no "use client") so both the
 * client form primitives (form.tsx) and server-rendered GET filter forms use
 * a single source of truth.
 */
export const CONTROL_CLASS =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-xs outline-none placeholder:text-gray-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:bg-gray-50 disabled:text-gray-500";

export const PRIMARY_BUTTON_CLASS =
  "rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-700 disabled:opacity-50";
