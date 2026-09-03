"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPatch } from "@/lib/client-api";
import type { AppointmentStatus } from "@/lib/domain/types";
import { APPOINTMENT_STATUSES, APPOINTMENT_STATUS_LABELS } from "@/lib/labels";

/**
 * Inline control (designed for table rows) that PATCHes a new appointment
 * status to /api/appointments/[id]. Every change is audit-logged server-side.
 */
export function AppointmentStatusControl({
  id,
  status,
}: {
  id: string;
  status: AppointmentStatus;
}) {
  const router = useRouter();
  const [value, setValue] = useState<AppointmentStatus>(status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply() {
    if (value === status) return;
    setPending(true);
    setError(null);
    const result = await apiPatch(`/api/appointments/${id}`, { status: value });
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      setValue(status);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="เปลี่ยนสถานะนัดหมาย"
        value={value}
        disabled={pending}
        onChange={(e) => setValue(e.target.value as AppointmentStatus)}
        className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-gray-900 shadow-xs outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:bg-gray-50"
      >
        {APPOINTMENT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {APPOINTMENT_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={apply}
        disabled={pending || value === status}
        className="rounded-lg bg-primary-600 px-2.5 py-1 text-xs font-semibold text-white shadow-xs hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "…" : "บันทึก"}
      </button>
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </div>
  );
}
