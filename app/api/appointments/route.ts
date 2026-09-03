import { store } from "@/lib/domain/store";
import type { CreateAppointmentInput } from "@/lib/domain/store";
import type { AppointmentStatus } from "@/lib/domain/types";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { optionalString, requiredEnum, requiredString } from "@/lib/validate";
import { APPOINTMENT_STATUSES, APPOINTMENT_TYPES } from "@/lib/labels";

/** GET /api/appointments?date=&status=&patientId=&providerId= */
export async function GET(request: Request) {
  const session = await getSession();
  return withApi("read", async () => {
    const url = new URL(request.url);
    const date = url.searchParams.get("date");
    const status = url.searchParams.get("status");
    const patientId = url.searchParams.get("patientId");
    const providerId = url.searchParams.get("providerId");

    const appointments = store.listAppointments(session.clinic.id, {
      date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
      status:
        status && (APPOINTMENT_STATUSES as readonly string[]).includes(status)
          ? (status as AppointmentStatus)
          : undefined,
      patientId: patientId || undefined,
      providerId: providerId || undefined,
    });
    return jsonOk(appointments);
  }, session);
}

/** POST /api/appointments — creates a SCHEDULED appointment (overlap → 409). */
export async function POST(request: Request) {
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const input: CreateAppointmentInput = {
      patientId: requiredString(body, "patientId"),
      providerId: requiredString(body, "providerId"),
      startTime: requiredString(body, "startTime"),
      endTime: requiredString(body, "endTime"),
      type: requiredEnum(body, "type", APPOINTMENT_TYPES),
      notes: optionalString(body, "notes"),
    };
    const appointment = store.createAppointment(session.clinic.id, input, session.actor);
    return jsonOk(appointment, { status: 201 });
  }, session);
}
