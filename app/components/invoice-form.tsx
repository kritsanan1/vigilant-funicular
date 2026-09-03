"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client-api";
import type { InvoiceDetail } from "@/lib/domain/types";
import { THAI_VAT_RATE, formatTHB } from "@/lib/format";
import { Field, FormError, SecondaryButton, Select, SubmitButton, TextInput } from "./form";

interface ItemDraft {
  key: number;
  description: string;
  quantity: string;
  unitPrice: string;
}

let nextKey = 1;

const EMPTY_ITEM = (): ItemDraft => ({
  key: nextKey++,
  description: "",
  quantity: "1",
  unitPrice: "",
});

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Mirrors computeTotals() in lib/domain/store.ts so the live preview always
 * matches the invoice the server will persist (VAT 7% on the discounted base).
 */
function previewTotals(items: ItemDraft[], discount: number) {
  const subtotal = round2(
    items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0),
  );
  const taxable = Math.max(0, subtotal - discount);
  const vatAmount = round2(taxable * THAI_VAT_RATE);
  return { subtotal, vatAmount, total: round2(taxable + vatAmount) };
}

/**
 * New-invoice form with dynamic line items and a live subtotal / VAT 7% /
 * total preview. Posts CreateInvoiceInput to /api/invoices.
 */
export function InvoiceForm({
  patients,
  encounters,
  defaultPatientId,
  onDone,
}: {
  patients: Array<{ id: string; hn: string; thaiName: string }>;
  /** Un-billed encounters that can be linked to this invoice. */
  encounters?: Array<{ id: string; patientId: string; label: string }>;
  defaultPatientId?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<ItemDraft[]>([EMPTY_ITEM()]);
  const [discount, setDiscount] = useState("0");

  const discountValue = Math.max(0, Number(discount) || 0);
  const totals = previewTotals(rows, discountValue);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const patientId = String(form.get("patientId") ?? "");
    if (!patientId) {
      setError("กรุณาเลือกผู้ป่วย");
      return;
    }

    const items = rows
      .map((row) => ({
        description: row.description.trim(),
        quantity: Number(row.quantity) || 0,
        unitPrice: Number(row.unitPrice) || 0,
      }))
      .filter((item) => item.description && item.quantity > 0);

    if (items.length === 0) {
      setError("กรุณาเพิ่มอย่างน้อย 1 รายการที่ระบุรายละเอียดและจำนวน");
      return;
    }

    setPending(true);
    const result = await apiPost<InvoiceDetail>("/api/invoices", {
      patientId,
      encounterId: form.get("encounterId") || undefined,
      items,
      discount: discountValue > 0 ? discountValue : undefined,
      dueInDays: form.get("dueInDays") ? Number(form.get("dueInDays")) : undefined,
    });
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    (event.target as HTMLFormElement).reset();
    setRows([EMPTY_ITEM()]);
    setDiscount("0");
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <FormError message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ผู้ป่วย" htmlFor="i-patient" required>
          <Select id="i-patient" name="patientId" required defaultValue={defaultPatientId ?? ""}>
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
        {encounters && encounters.length > 0 ? (
          <Field label="เชื่อมกับการรักษา (ถ้ามี)" htmlFor="i-encounter">
            <Select id="i-encounter" name="encounterId" defaultValue="">
              <option value="">— ไม่เชื่อมกับการรักษา —</option>
              {encounters
                .filter((e) => !defaultPatientId || e.patientId === defaultPatientId)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.label}
                  </option>
                ))}
            </Select>
          </Field>
        ) : null}
      </div>

      {/* -- Dynamic line items ------------------------------------------------ */}
      <fieldset className="rounded-lg border border-gray-200 p-4">
        <legend className="px-2 text-sm font-semibold text-gray-700">รายการค่าใช้จ่าย</legend>
        <div className="space-y-3">
          {rows.map((row, index) => (
            <div key={row.key} className="grid gap-2 sm:grid-cols-[3fr_0.7fr_1fr_auto] sm:items-center">
              <TextInput
                aria-label={`รายการที่ ${index + 1}`}
                placeholder="ค่าตรวจ / ค่ายา / ค่าหัตถการ"
                value={row.description}
                onChange={(e) => updateRow(row.key, "description", e.target.value)}
              />
              <TextInput
                aria-label="จำนวน"
                type="number"
                min={1}
                step={1}
                value={row.quantity}
                onChange={(e) => updateRow(row.key, "quantity", e.target.value)}
              />
              <TextInput
                aria-label="ราคาต่อหน่วย (บาท)"
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                value={row.unitPrice}
                onChange={(e) => updateRow(row.key, "unitPrice", e.target.value)}
              />
              <SecondaryButton onClick={() => removeRow(row.key)}>ลบ</SecondaryButton>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, EMPTY_ITEM()])}
          className="mt-3 text-sm font-medium text-primary-700 hover:underline"
        >
          + เพิ่มรายการ
        </button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ส่วนลด (บาท)" htmlFor="i-discount" hint="หักก่อนคิด VAT">
          <TextInput
            id="i-discount"
            name="discount"
            type="number"
            min={0}
            step="0.01"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
        </Field>
        <Field label="กำหนดชำระภายใน (วัน)" htmlFor="i-due">
          <Select id="i-due" name="dueInDays" defaultValue="14">
            {[0, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {d === 0 ? "ชำระทันที" : `${d} วัน`}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {/* -- Live totals preview (mirrors server computeTotals) ----------------- */}
      <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-4 text-sm">
        <dl className="space-y-1.5">
          <div className="flex justify-between text-gray-600">
            <dt>ยอดรวมก่อนส่วนลด</dt>
            <dd className="font-medium">{formatTHB(totals.subtotal, 2)}</dd>
          </div>
          <div className="flex justify-between text-gray-600">
            <dt>ส่วนลด</dt>
            <dd className="font-medium">−{formatTHB(Math.min(discountValue, totals.subtotal), 2)}</dd>
          </div>
          <div className="flex justify-between text-gray-600">
            <dt>VAT 7%</dt>
            <dd className="font-medium">{formatTHB(totals.vatAmount, 2)}</dd>
          </div>
          <div className="flex justify-between border-t border-primary-100 pt-2 text-base font-semibold text-primary-800">
            <dt>ยอดชำระทั้งสิ้น</dt>
            <dd>{formatTHB(totals.total, 2)}</dd>
          </div>
        </dl>
      </div>

      <SubmitButton pending={pending}>ออกใบแจ้งหนี้</SubmitButton>
    </form>
  );

  function updateRow(key: number, field: keyof ItemDraft, value: string) {
    setRows((rs) => rs.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  }

  function removeRow(key: number) {
    setRows((rs) => (rs.length === 1 ? rs : rs.filter((row) => row.key !== key)));
  }
}
