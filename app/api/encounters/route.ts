import { store } from "@/lib/domain/store";
import type { CreateEncounterInput } from "@/lib/domain/store";
import { BadRequestError } from "@/lib/domain/errors";
import type { Prescription, Vitals } from "@/lib/domain/types";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { optionalNumber, optionalString, requiredString } from "@/lib/validate";

/** GET /api/encounters?patientId= — EMR list (latest first). */
export async function GET(request: Request) {
  const session = await getSession();
  return withApi("read", async () => {
    const url = new URL(request.url);
    const patientId = url.searchParams.get("patientId") || undefined;
    return jsonOk(store.listEncounters(session.clinic.id, patientId));
  }, session);
}

/** POST /api/encounters — record an encounter (ICD-10 uppercased server-side). */
export async function POST(request: Request) {
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const input: CreateEncounterInput = {
      patientId: requiredString(body, "patientId"),
      providerId: requiredString(body, "providerId"),
      appointmentId: optionalString(body, "appointmentId"),
      chiefComplaint: requiredString(body, "chiefComplaint"),
      diagnosisCode: requiredString(body, "diagnosisCode"),
      diagnosisText: optionalString(body, "diagnosisText") ?? "",
      vitals: parseVitals(body.vitals),
      treatment: requiredString(body, "treatment"),
      prescriptions: parsePrescriptions(body.prescriptions),
      followUpAt: optionalString(body, "followUpAt"),
    };
    const encounter = store.createEncounter(session.clinic.id, input, session.actor);
    return jsonOk(encounter, { status: 201 });
  }, session);
}

/** Defensive vitals parsing — every field optional, wrong shapes → 400. */
function parseVitals(value: unknown): Vitals | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new BadRequestError("\"vitals\" must be an object");
  }
  const raw = value as Record<string, unknown>;
  return {
    bloodPressure: optionalString(raw, "bloodPressure"),
    pulse: optionalNumber(raw, "pulse"),
    temperatureC: optionalNumber(raw, "temperatureC"),
    weightKg: optionalNumber(raw, "weightKg"),
    heightCm: optionalNumber(raw, "heightCm"),
  };
}

/** Defensive prescriptions parsing — each row needs drug/dosage/frequency/durationDays. */
function parsePrescriptions(value: unknown): Prescription[] {
  if (value === undefined || value === null || value === "") return [];
  if (!Array.isArray(value)) {
    throw new BadRequestError("\"prescriptions\" must be an array of objects");
  }
  return value.map((row) => {
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      throw new BadRequestError("each prescription must be an object");
    }
    const raw = row as Record<string, unknown>;
    const durationDays = optionalNumber(raw, "durationDays");
    return {
      drug: requiredString(raw, "drug"),
      dosage: requiredString(raw, "dosage"),
      frequency: requiredString(raw, "frequency"),
      durationDays: durationDays === undefined ? 0 : durationDays,
    };
  });
}
