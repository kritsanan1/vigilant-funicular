"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPatch } from "@/lib/client-api";

/**
 * Archive / unarchive a patient (soft delete so PDPA history is retained).
 * PATCH /api/patients/[id] with { archived: boolean }.
 */
export function PatientArchiveControl({
  id,
  archived,
}: {
  id: string;
  archived: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setPending(true);
    setError(null);
    const result = await apiPatch(`/api/patients/${id}`, { archived: !archived });
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={
          archived
            ? "rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-700 disabled:opacity-50"
            : "rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 shadow-xs hover:bg-rose-50 disabled:opacity-50"
        }
      >
        {pending
          ? "กำลังบันทึก…"
          : archived
            ? "กู้คืนประวัติผู้ป่วย"
            : "จัดเก็บประวัติ (Archive)"}
      </button>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
