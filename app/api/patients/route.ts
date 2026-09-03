import { store } from "@/lib/domain/store";
import type { CreatePatientInput } from "@/lib/domain/store";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import {
  optionalBoolean,
  optionalEnum,
  optionalString,
  requiredEnum,
  requiredString,
  stringArray,
} from "@/lib/validate";
import { BLOOD_TYPES, CONSENT_CHANNELS, GENDERS } from "@/lib/labels";

/** GET /api/patients?q=&archived=1 — tenant-scoped patient registry. */
export async function GET(request: Request) {
  const session = await getSession();
  return withApi("read", async () => {
    const url = new URL(request.url);
    const search = url.searchParams.get("q") ?? undefined;
    const includeArchived = url.searchParams.get("archived") === "1";
    const patients = store.listPatients(session.clinic.id, {
      search: search?.trim() || undefined,
      includeArchived,
    });
    return jsonOk(patients);
  }, session);
}

/** POST /api/patients — register a patient (PDPA consent recorded). */
export async function POST(request: Request) {
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const input: CreatePatientInput = {
      thaiName: requiredString(body, "thaiName"),
      englishName: optionalString(body, "englishName"),
      dateOfBirth: requiredString(body, "dateOfBirth"),
      gender: requiredEnum(body, "gender", GENDERS),
      phone: requiredString(body, "phone"),
      email: optionalString(body, "email"),
      thaiId: optionalString(body, "thaiId"),
      bloodType: optionalEnum(body, "bloodType", BLOOD_TYPES),
      allergies: stringArray(body, "allergies"),
      chronicConditions: stringArray(body, "chronicConditions"),
      notes: optionalString(body, "notes"),
      marketingConsent: optionalBoolean(body, "marketingConsent"),
      consentChannel: optionalEnum(body, "consentChannel", CONSENT_CHANNELS),
    };
    const patient = store.createPatient(session.clinic.id, input, session.actor);
    return jsonOk(patient, { status: 201 });
  }, session);
}
