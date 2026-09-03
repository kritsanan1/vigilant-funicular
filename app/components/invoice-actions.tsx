"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/client-api";
import type { InvoiceStatus, PaymentMethod } from "@/lib/domain/types";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/labels";

/**
 * Pay / void actions for a single invoice (billing detail page).
 * - Pay → POST /api/invoices/[id]/pay with the chosen payment method
 * - Void → POST /api/invoices/[id]/void
 * Both are rejected server-side when the status does not allow them
 * (409 Conflict with a Thai message shown inline).
 */
export function InvoiceActions({ id, status }: { id: string; status: InvoiceStatus }) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>("PROMPTPAY_QR");
  const [pending, setPending] = useState<"pay" | "void" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canPay = status === "ISSUED" || status === "OVERDUE" || status === "PARTIALLY_PAID";
  const canVoid = status !== "PAID" && status !== "VOID";

  async function pay() {
    setPending("pay");
    setError(null);
    const result = await apiPost(`/api/invoices/${id}/pay`, { paymentMethod: method });
    setPending(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.refresh();
  }

  async function voidInvoice() {
    setPending("void");
    setError(null);
    const result = await apiPost(`/api/invoices/${id}/void`, {});
    setPending(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.refresh();
  }

  if (!canPay && !canVoid) {
    return null;
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        {canPay ? (
          <div className="flex items-end gap-2">
            <label htmlFor="pay-method" className="sr-only">
              ช่องทางชำระเงิน
            </label>
            <select
              id="pay-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              disabled={pending !== null}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-xs outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABELS[m]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={pay}
              disabled={pending !== null}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
            >
              {pending === "pay" ? "กำลังบันทึก…" : "บันทึกชำระเงิน"}
            </button>
          </div>
        ) : null}
        {canVoid ? (
          <button
            type="button"
            onClick={voidInvoice}
            disabled={pending !== null}
            className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 shadow-xs hover:bg-rose-50 disabled:opacity-50"
          >
            {pending === "void" ? "กำลังยกเลิก…" : "ยกเลิกใบแจ้งหนี้"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
