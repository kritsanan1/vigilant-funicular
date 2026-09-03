"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client-api";
import type { AppointmentDetail } from "@/lib/domain/types";
import { Field, FormError, Select, SubmitButton, Textarea, TextInput } from "./form";
import { APPOINTMENT_TYPES, APPOINTMENT_TYPE_LABELS, STAFF_ROLE_LABELS } from "@/lib/labels";

export interface PatientOption {
  id: string;
  hn: string;
  thaiName: string;
}

export interface ProviderOption {
  id: string;
  name: string;
  role: keyof typeof STAFF_ROLE_LABELS;
}

const DURATIONS = [15, 30, 45, 60] as const;

/**
 * New-appointment form. Start/end are built as UTC instants from the
 * date + time + duration inputs (the demo seed also uses clinic-local
 * times stored as UTC — see docs/ARCHITECTURE.md).
 */
export function AppointmentForm({
  patients,
  providers,
  defaultPatientId,
  onDone,
}: {
  patients: PatientOption[];
  providers: ProviderOption[];
  defaultPatientId?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patientOptions = useMemo(
    () =>
      [...patients]
        .sort((a, b) => a.thaiName.localeCompare(b.thaiName, "th"))
        .map((p) => ({ value: p.id, label: `${p.thaiName} (${p.hn})` })),
    [patients],
  );

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const date = String(form.get("date") ?? "");
    const time = String(form.get("time") ?? "");
    const duration = Number(form.get("duration") ?? 30);
    if (!date || !time) {
      setError("กรุณาระบุวันที่และเวลาที่นัด");
      return;
    }

    const start = new Date(`${date}T${time}:00Z`);
    if (Number.isNaN(start.getTime())) {
      setError("รูปแบบวันที่/เวลาไม่ถูกต้อง");
      return;
    }
    const end = new Date(start.getTime() + duration * 60_000);

    setPending(true);
    const result = await apiPost<AppointmentDetail>("/api/appointments", {
      patientId: form.get("patientId"),
      providerId: form.get("providerId"),
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      type: form.get("type"),
      notes: form.get("notes"),
    });
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    (event.target as HTMLFormElement).reset();
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <FormError message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ผู้ป่วย" htmlFor="a-patient" required>
          <Select id="a-patient" name="patientId" required defaultValue={defaultPatientId ?? ""}>
            <option value="" disabled>
              — เลือกผู้ป่วย —
            </option>
            {patientOptions.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="ผู้ให้การรักษา" htmlFor="a-provider" required>
          <Select id="a-provider" name="providerId" required defaultValue="">
            <option value="" disabled>
              — เลือกแพทย์/บุคลากร —
            </option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {STAFF_ROLE_LABELS[p.role]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="วันที่" htmlFor="a-date" required>
          <TextInput id="a-date" name="date" type="date" required />
        </Field>
        <Field label="เวลาเริ่ม" htmlFor="a-time" required hint="เวลาแสดงตามเข็มนาฬิกาคลินิก (UTC)">
          <TextInput id="a-time" name="time" type="time" required step={900} />
        </Field>
        <Field label="ระยะเวลา (นาที)" htmlFor="a-duration" required>
          <Select id="a-duration" name="duration" defaultValue="30">
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d} นาที
              </option>
            ))}
          </Select>
        </Field>
        <Field label="ประเภทการนัดหมาย" htmlFor="a-type" required>
          <Select id="a-type" name="type" required defaultValue="CONSULTATION">
            {APPOINTMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {APPOINTMENT_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="หมายเหตุ" htmlFor="a-notes">
        <Textarea id="a-notes" name="notes" rows={2} placeholder="อาการเบื้องต้น/หมายเหตุ" />
      </Field>

      <SubmitButton pending={pending}>สร้างนัดหมาย</SubmitButton>
    </form>
  );
}
