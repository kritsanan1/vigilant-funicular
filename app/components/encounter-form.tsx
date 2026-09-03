"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client-api";
import type { EncounterDetail } from "@/lib/domain/types";
import {
  Field,
  FormError,
  SecondaryButton,
  Select,
  SubmitButton,
  Textarea,
  TextInput,
} from "./form";
import { STAFF_ROLE_LABELS } from "@/lib/labels";
import type { ProviderOption } from "./appointment-form";

interface PrescriptionDraft {
  key: number;
  drug: string;
  dosage: string;
  frequency: string;
  durationDays: string;
}

let nextKey = 1;

const EMPTY_RX = (): PrescriptionDraft => ({
  key: nextKey++,
  drug: "",
  dosage: "",
  frequency: "",
  durationDays: "7",
});

/**
 * Clinical encounter form (EMR): chief complaint, ICD-10 diagnosis, vitals,
 * treatment, dynamic prescription rows and an optional follow-up date.
 */
export function EncounterForm({
  patients,
  providers,
  defaultPatientId,
  defaultProviderId,
  appointments,
  onDone,
}: {
  patients: Array<{ id: string; hn: string; thaiName: string }>;
  providers: ProviderOption[];
  defaultPatientId?: string;
  defaultProviderId?: string;
  /** Today's not-yet-completed appointments, linkable to this encounter. */
  appointments?: Array<{ id: string; patientId: string; patientName: string; time: string }>;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rxRows, setRxRows] = useState<PrescriptionDraft[]>([EMPTY_RX()]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    if (!patientId) {
      setError("กรุณาเลือกผู้ป่วย");
      return;
    }

    const bp = String(form.get("bp") ?? "").trim();

    const prescriptions = rxRows
      .map((row) => ({
        drug: row.drug.trim(),
        dosage: row.dosage.trim(),
        frequency: row.frequency.trim(),
        durationDays: Number(row.durationDays) || 0,
      }))
      .filter((rx) => rx.drug && rx.dosage && rx.frequency && rx.durationDays > 0);

    setPending(true);
    const result = await apiPost<EncounterDetail>("/api/encounters", {
      patientId,
      providerId: form.get("providerId"),
      appointmentId: form.get("appointmentId") || undefined,
      chiefComplaint: form.get("chiefComplaint"),
      diagnosisCode: form.get("diagnosisCode"),
      diagnosisText: form.get("diagnosisText"),
      vitals: {
        bloodPressure: bp || undefined,
        pulse: form.get("pulse") ? Number(form.get("pulse")) : undefined,
        temperatureC: form.get("temp") ? Number(form.get("temp")) : undefined,
        weightKg: form.get("weight") ? Number(form.get("weight")) : undefined,
        heightCm: form.get("height") ? Number(form.get("height")) : undefined,
      },
      treatment: form.get("treatment"),
      prescriptions,
      followUpAt: form.get("followUpAt")
        ? new Date(`${form.get("followUpAt")}T00:00:00Z`).toISOString()
        : undefined,
    });
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    (event.target as HTMLFormElement).reset();
    setRxRows([EMPTY_RX()]);
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <FormError message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ผู้ป่วย" htmlFor="e-patient" required>
          <Select id="e-patient" name="patientId" required defaultValue={defaultPatientId ?? ""}>
            <option value="" disabled>
              — เลือกผู้ป่วย —
            </option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.thaiName} ({p.hn})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="ผู้ให้การรักษา" htmlFor="e-provider" required>
          <Select id="e-provider" name="providerId" required defaultValue={defaultProviderId ?? ""}>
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
        <Field label="อาการสำคัญ (Chief complaint)" htmlFor="e-cc" required className="sm:col-span-2">
          <TextInput id="e-cc" name="chiefComplaint" required placeholder="ไอเป็นเวลา 3 วัน มีเสมหะ" />
        </Field>
        <Field label="รหัสวินิจฉัย ICD-10" htmlFor="e-icd" required hint="เช่น J06.9 (ระบบจะพิมพ์ใหญ่อัตโนมัติ)">
          <TextInput id="e-icd" name="diagnosisCode" required placeholder="J06.9" />
        </Field>
        <Field label="คำอธิบายการวินิจฉัย" htmlFor="e-dx">
          <TextInput id="e-dx" name="diagnosisText" placeholder="หวัดเฉียบพลัน ทางเดินหายใจส่วนบน" />
        </Field>
      </div>

      <fieldset className="rounded-lg border border-gray-200 p-4">
        <legend className="px-2 text-sm font-semibold text-gray-700">อาการชีพ (Vitals)</legend>
        <div className="grid gap-4 sm:grid-cols-5">
          <Field label="ความดัน (mmHg)" htmlFor="e-bp">
            <TextInput id="e-bp" name="bp" placeholder="120/80" />
          </Field>
          <Field label="ชีพจร" htmlFor="e-pulse">
            <TextInput id="e-pulse" name="pulse" type="number" min={0} inputMode="numeric" placeholder="76" />
          </Field>
          <Field label="อุณหภูมิ (°C)" htmlFor="e-temp">
            <TextInput id="e-temp" name="temp" type="number" step="0.1" min={0} placeholder="37.5" />
          </Field>
          <Field label="น้ำหนัก (กก.)" htmlFor="e-weight">
            <TextInput id="e-weight" name="weight" type="number" step="0.1" min={0} placeholder="62" />
          </Field>
          <Field label="ส่วนสูง (ซม.)" htmlFor="e-height">
            <TextInput id="e-height" name="height" type="number" step="0.1" min={0} placeholder="170" />
          </Field>
        </div>
      </fieldset>

      <Field label="แนวทางการรักษา" htmlFor="e-tx" required>
        <Textarea id="e-tx" name="treatment" rows={2} required placeholder="ให้ยาลดไอ ยาลดน้ำมูก พักผ่อนมากขึ้น" />
      </Field>

      {/* -- Dynamic prescription rows -------------------------------------- */}
      <fieldset className="rounded-lg border border-gray-200 p-4">
        <legend className="px-2 text-sm font-semibold text-gray-700">ใบสั่งยา (Prescriptions)</legend>
        <div className="space-y-3">
          {rxRows.map((row, index) => (
            <div key={row.key} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_0.8fr_auto]">
              <TextInput
                aria-label={`ยาที่ ${index + 1}`}
                placeholder="ชื่อยา เช่น พาราเซตามอล 500mg"
                value={row.drug}
                onChange={(e) => updateRx(row.key, "drug", e.target.value)}
              />
              <TextInput
                aria-label="ขนาดยา"
                placeholder="1 เม็ด"
                value={row.dosage}
                onChange={(e) => updateRx(row.key, "dosage", e.target.value)}
              />
              <TextInput
                aria-label="ความถี่"
                placeholder="วันละ 3 ครั้ง"
                value={row.frequency}
                onChange={(e) => updateRx(row.key, "frequency", e.target.value)}
              />
              <TextInput
                aria-label="จำนวนวัน"
                type="number"
                min={1}
                value={row.durationDays}
                onChange={(e) => updateRx(row.key, "durationDays", e.target.value)}
              />
              <SecondaryButton onClick={() => removeRx(row.key)}>ลบ</SecondaryButton>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setRxRows((rows) => [...rows, EMPTY_RX()])}
          className="mt-3 text-sm font-medium text-primary-700 hover:underline"
        >
          + เพิ่มรายการยา
        </button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        {appointments && appointments.length > 0 ? (
          <Field label="เชื่อมกับนัดหมาย (ถ้ามี)" htmlFor="e-appt" hint="เมื่อบันทึกแล้วนัดหมายจะถูกทำเครื่องหมายว่าเสร็จสิ้น">
            <Select id="e-appt" name="appointmentId" defaultValue="">
              <option value="">— ไม่เชื่อมกับนัดหมาย —</option>
              {appointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.patientName} · {a.time}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="นัดติดตาม (ถ้ามี)" htmlFor="e-followup">
          <TextInput id="e-followup" name="followUpAt" type="date" />
        </Field>
      </div>

      <SubmitButton pending={pending}>บันทึกการรักษา</SubmitButton>
    </form>
  );

  function updateRx(key: number, field: keyof PrescriptionDraft, value: string) {
    setRxRows((rows) =>
      rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  function removeRx(key: number) {
    setRxRows((rows) => (rows.length === 1 ? rows : rows.filter((row) => row.key !== key)));
  }
}
