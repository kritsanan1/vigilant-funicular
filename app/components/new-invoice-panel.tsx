"use client";

import { Disclosure } from "./form";
import { InvoiceForm } from "./invoice-form";
import type { PatientOption } from "./appointment-form";

/** Toggle panel wrapping the new-invoice form (client wrapper). */
export function NewInvoicePanel({
  patients,
  encounters,
  defaultPatientId,
}: {
  patients: PatientOption[];
  encounters: Array<{ id: string; patientId: string; label: string }>;
  defaultPatientId?: string;
}) {
  return (
    <Disclosure label="＋ ออกใบแจ้งหนี้" closeLabel="ปิดแบบฟอร์ม">
      {({ close }) => (
        <InvoiceForm
          patients={patients}
          encounters={encounters}
          defaultPatientId={defaultPatientId}
          onDone={close}
        />
      )}
    </Disclosure>
  );
}
