"use client";

import { Disclosure } from "./form";
import { AppointmentForm } from "./appointment-form";
import type { PatientOption, ProviderOption } from "./appointment-form";

/** Toggle panel wrapping the new-appointment form (client wrapper). */
export function NewAppointmentPanel({
  patients,
  providers,
  defaultPatientId,
}: {
  patients: PatientOption[];
  providers: ProviderOption[];
  defaultPatientId?: string;
}) {
  return (
    <Disclosure label="＋ สร้างนัดหมาย" closeLabel="ปิดแบบฟอร์ม">
      {({ close }) => (
        <AppointmentForm
          patients={patients}
          providers={providers}
          defaultPatientId={defaultPatientId}
          onDone={close}
        />
      )}
    </Disclosure>
  );
}
