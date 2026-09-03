"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPatch } from "@/lib/client-api";
import { Field, FormError, SubmitButton, TextInput } from "./form";

/**
 * Adjust stock for one inventory item.
 *
 * NOTE: the API sets the ABSOLUTE on-hand quantity (item.quantity = input),
 * not a delta — so this input expects the NEW total after counting, not the
 * amount to add/remove.
 */
export function StockAdjustControl({ id, quantity }: { id: string; quantity: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const next = Number(form.get("quantity"));
    if (!Number.isFinite(next) || next < 0) {
      setError("กรุณาระบุจำนวนใหม่ให้ถูกต้อง (ตั้งแต่ 0 ขึ้นไป)");
      return;
    }

    setPending(true);
    const result = await apiPatch(`/api/inventory/${id}`, {
      quantity: next,
      reason: form.get("reason") || undefined,
    });
    setPending(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    (event.target as HTMLFormElement).reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      {error ? <FormError message={error} /> : null}
      <div className="grid gap-3 sm:grid-cols-[0.8fr_2fr_auto] sm:items-end">
        <Field
          label="จำนวนใหม่ (ทั้งหมด)"
          htmlFor={`qty-${id}`}
          required
          hint={`ปัจจุบัน ${quantity} หน่วย — ป้อนยอดรวมใหม่ ไม่ใช่จำนวนที่เพิ่ม/ลด`}
        >
          <TextInput
            id={`qty-${id}`}
            name="quantity"
            type="number"
            min={0}
            required
            defaultValue={quantity}
          />
        </Field>
        <Field label="เหตุผลการปรับ" htmlFor={`reason-${id}`}>
          <TextInput id={`reason-${id}`} name="reason" placeholder="รับของเข้า / เบิกใช้ / ตรวจนับสต๊อก" />
        </Field>
        <SubmitButton pending={pending}>ปรับสต๊อก</SubmitButton>
      </div>
    </form>
  );
}
