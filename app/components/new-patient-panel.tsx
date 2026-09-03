"use client";

import { Disclosure } from "./form";
import { PatientForm } from "./patient-form";

/**
 * Toggle panel wrapping the new-patient form. Client-side wrapper so the
 * render-prop children of Disclosure never crosses the server/client
 * component boundary (functions are not serializable).
 */
export function NewPatientPanel() {
  return (
    <Disclosure label="＋ เพิ่มผู้ป่วย" closeLabel="ปิดแบบฟอร์ม">
      {({ close }) => <PatientForm onDone={close} />}
    </Disclosure>
  );
}
