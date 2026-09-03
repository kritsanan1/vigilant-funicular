import { store } from "@/lib/domain/store";
import type { UpdatePatientInput } from "@/lib/domain/store";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import {
  optionalBoolean,
  optionalEnum,
  optionalString,
  stringArray,
} from "@/lib/validate";
import { BLOOD_TYPES, CONSENT_CHANNELS, GENDERS } from "@/lib/labels";

type Params = { params: Promise<{ id: string }> };

/** GET /api/patients/[id] */
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("read", async () => {
    return jsonOk(store.getPatient(session.clinic.id, id));
  }, session);
}

/** PATCH /api/patients/[id] — partial update incl. archive/unarchive. */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const patch: UpdatePatientInput = {};

    if ("thaiName" in body) patch.thaiName = optionalString(body, "thaiName");
    if ("englishName" in body) patch.englishName = optionalString(body, "englishName");
    if ("dateOfBirth" in body) patch.dateOfBirth = optionalString(body, "dateOfBirth");
    if ("gender" in body) patch.gender = optionalEnum(body, "gender", GENDERS);
    if ("phone" in body) patch.phone = optionalString(body, "phone");
    if ("email" in body) patch.email = optionalString(body, "email");
    if ("thaiId" in body) patch.thaiId = optionalString(body, "thaiId");
    if ("bloodType" in body) patch.bloodType = optionalEnum(body, "bloodType", BLOOD_TYPES);
    if ("allergies" in body) patch.allergies = stringArray(body, "allergies");
    if ("chronicConditions" in body)
      patch.chronicConditions = stringArray(body, "chronicConditions");
    if ("notes" in body) patch.notes = optionalString(body, "notes");
    if ("marketingConsent" in body)
      patch.marketingConsent = optionalBoolean(body, "marketingConsent");
    if ("consentChannel" in body)
      patch.consentChannel = optionalEnum(body, "consentChannel", CONSENT_CHANNELS);
    if ("archived" in body) patch.archived = optionalBoolean(body, "archived");

    return jsonOk(store.updatePatient(session.clinic.id, id, patch, session.actor));
  }, session);
}
