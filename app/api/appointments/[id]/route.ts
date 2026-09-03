import { store } from "@/lib/domain/store";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { requiredEnum } from "@/lib/validate";
import { APPOINTMENT_STATUSES } from "@/lib/labels";

type Params = { params: Promise<{ id: string }> };

/** GET /api/appointments/[id] */
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("read", async () => {
    return jsonOk(store.getAppointment(session.clinic.id, id));
  }, session);
}

/** PATCH /api/appointments/[id] — status transition (audit-logged). */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const status = requiredEnum(body, "status", APPOINTMENT_STATUSES);
    return jsonOk(store.updateAppointmentStatus(session.clinic.id, id, status, session.actor));
  }, session);
}
