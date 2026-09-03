"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client-api";
import type { Patient } from "@/lib/domain/types";
import {
  Checkbox,
  Field,
  FormError,
  Select,
  SubmitButton,
  Textarea,
  TextInput,
} from "./form";
import { BLOOD_TYPES, CONSENT_CHANNELS, GENDERS } from "@/lib/labels";
import {
  BLOOD_TYPE_LABELS,
  CONSENT_CHANNEL_LABELS,
  GENDER_LABELS,
} from "@/lib/labels";

/**
 * New-patient registration form (PDPA consent included).
 * POSTs to /api/patients then refreshes the server-rendered list.
 */
export function PatientForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [marketing, setMarketing] = useState(true);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const allergies = String(form.get("allergies") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const chronic = String(form.get("chronicConditions") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const result = await apiPost<Patient>("/api/patients", {
      thaiName: form.get("thaiName"),
      englishName: form.get("englishName"),
      dateOfBirth: form.get("dateOfBirth"),
      gender: form.get("gender"),
      phone: form.get("phone"),
      email: form.get("email"),
      thaiId: form.get("thaiId"),
      bloodType: form.get("bloodType"),
      allergies,
      chronicConditions: chronic,
      notes: form.get("notes"),
      marketingConsent: marketing,
      consentChannel: form.get("consentChannel"),
    });
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    (event.target as HTMLFormElement).reset();
    setMarketing(true);
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <FormError message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ชื่อ-นามสกุล (ไทย)" htmlFor="p-thaiName" required>
          <TextInput id="p-thaiName" name="thaiName" required placeholder="สมชาย ใจดี" />
        </Field>
        <Field label="ชื่อ-นามสกุล (อังกฤษ)" htmlFor="p-englishName">
          <TextInput id="p-englishName" name="englishName" placeholder="Somchai Jaidee" />
        </Field>
        <Field label="วันเกิด" htmlFor="p-dob" required>
          <TextInput id="p-dob" name="dateOfBirth" type="date" required />
        </Field>
        <Field label="เพศ" htmlFor="p-gender" required>
          <Select id="p-gender" name="gender" required defaultValue="FEMALE">
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {GENDER_LABELS[g]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="เบอร์โทรศัพท์" htmlFor="p-phone" required hint="9–10 หลัก เช่น 0812345678">
          <TextInput id="p-phone" name="phone" required inputMode="tel" placeholder="0812345678" />
        </Field>
        <Field label="อีเมล" htmlFor="p-email">
          <TextInput id="p-email" name="email" type="email" placeholder="somchai@example.com" />
        </Field>
        <Field
          label="เลขบัตรประชาชน"
          htmlFor="p-thaiId"
          hint="13 หลัก — แสดงแบบปกปิดในหน้ารายการตาม PDPA"
        >
          <TextInput id="p-thaiId" name="thaiId" inputMode="numeric" maxLength={13} placeholder="310120xxxxxx x" />
        </Field>
        <Field label="หมู่เลือด" htmlFor="p-bloodType">
          <Select id="p-bloodType" name="bloodType" defaultValue="">
            <option value="">— ไม่ระบุ —</option>
            {BLOOD_TYPES.map((b) => (
              <option key={b} value={b}>
                {BLOOD_TYPE_LABELS[b]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="ประวัติการแพ้ยา" htmlFor="p-allergies" hint="คั่นด้วยเครื่องหมายจุลภาค">
          <TextInput id="p-allergies" name="allergies" placeholder="พาราเซตามอล, แอสไพริน" />
        </Field>
        <Field label="โรคเรื้อรัง" htmlFor="p-chronic" hint="คั่นด้วยเครื่องหมายจุลภาค">
          <TextInput id="p-chronic" name="chronicConditions" placeholder="เบาหวาน, ความดันโลหิตสูง" />
        </Field>
      </div>

      <Field label="บันทึกเพิ่มเติม" htmlFor="p-notes">
        <Textarea id="p-notes" name="notes" rows={2} placeholder="หมายเหตุอื่น ๆ" />
      </Field>

      <div className="flex flex-wrap items-center gap-4">
        <Checkbox
          id="p-marketing"
          label="ผู้ป่วยยินยอมให้ติดต่อ/แจ้งเตือน (PDPA)"
          checked={marketing}
          onChange={setMarketing}
        />
        <div className="w-40">
          <Select name="consentChannel" defaultValue="PAPER" aria-label="ช่องทางการยินยอม">
            {CONSENT_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {CONSENT_CHANNEL_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <SubmitButton pending={pending}>บันทึกผู้ป่วยใหม่</SubmitButton>
    </form>
  );
}
