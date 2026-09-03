"use client";

import { Disclosure } from "./form";
import { EncounterForm } from "./encounter-form";
import type { PatientOption, ProviderOption } from "./appointment-form";

/** Toggle panel wrapping the encounter (EMR) form (client wrapper). */
export function NewEncounterPanel({
  patients,
  providers,
  appointments,
  defaultPatientId,
}: {
  patients: PatientOption[];
  providers: ProviderOption[];
  appointments: Array<{ id: string; patientId: string; patientName: string; time: string }>;
  defaultPatientId?: string;
}) {
  return (
    <Disclosure label="＋ บันทึกการรักษา" closeLabel="ปิดแบบฟอร์ม">
      {({ close }) => (
        <EncounterForm
          patients={patients}
          providers={providers}
          appointments={appointments}
          defaultPatientId={defaultPatientId}
          onDone={close}
        />
      )}
    </Disclosure>
  );
}
