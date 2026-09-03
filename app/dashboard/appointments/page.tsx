import Link from "next/link";
import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import { formatDate, formatTime, todayIsoDate } from "@/lib/format";
import { APPOINTMENT_STATUSES, APPOINTMENT_STATUS_LABELS } from "@/lib/labels";
import { EmptyState, PageHeader, StatCard } from "../../components/ui";
import { TableShell, Td, Th } from "../../components/table";
import { AppointmentTypeBadge, StatusBadge } from "../../components/badges";
import { AppointmentStatusControl } from "../../components/appointment-status-control";
import { NewAppointmentPanel } from "../../components/new-appointment-panel";
import { CONTROL_CLASS, PRIMARY_BUTTON_CLASS } from "../../components/control-styles";

/**
 * Appointment schedule: date + status filters (GET form), per-row inline
 * status control (PATCH) and the new-appointment disclosure panel.
 */
export const dynamic = "force-dynamic";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { clinic } = await getSession();
  const sp = await searchParams;
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayIsoDate();
  const status = typeof sp.status === "string" && (APPOINTMENT_STATUSES as readonly string[]).includes(sp.status)
    ? (sp.status as (typeof APPOINTMENT_STATUSES)[number])
    : undefined;

  const appointments = store.listAppointments(clinic.id, {
    date,
    status,
  });
  const providers = store.listProviders(clinic.id);
  const patients = store
    .listPatients(clinic.id)
    .map((p) => ({ id: p.id, hn: p.hn, thaiName: p.thaiName }));

  const counts = {
    total: appointments.length,
    waiting: appointments.filter((a) => a.status === "SCHEDULED" || a.status === "CONFIRMED").length,
    inRoom: appointments.filter((a) => a.status === "ARRIVED" || a.status === "IN_PROGRESS").length,
    done: appointments.filter((a) => a.status === "COMPLETED").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตารางนัดหมาย"
        description={`${clinic.thaiName} · ${formatDate(`${date}T00:00:00Z`)} (เวลาคลินิก UTC)`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="นัดหมายทั้งหมด" value={String(counts.total)} accent="primary" />
        <StatCard label="รอยืนยัน/รอถึงกำหนด" value={String(counts.waiting)} accent="slate" />
        <StatCard label="มาถึง/กำลังตรวจ" value={String(counts.inRoom)} accent="amber" />
        <StatCard label="เสร็จสิ้น" value={String(counts.done)} accent="emerald" />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <form action="/dashboard/appointments" method="get" className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <label htmlFor="apt-date" className="block text-sm font-medium text-gray-700">
              วันที่
            </label>
            <input
              id="apt-date"
              name="date"
              type="date"
              defaultValue={date}
              className={CONTROL_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="apt-status" className="block text-sm font-medium text-gray-700">
              สถานะ
            </label>
            <select id="apt-status" name="status" defaultValue={status ?? ""} className={CONTROL_CLASS}>
              <option value="">ทุกสถานะ</option>
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {APPOINTMENT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={PRIMARY_BUTTON_CLASS}>
            แสดง
          </button>
        </form>
        <div className="flex items-center gap-3">
          <Link href="/dashboard/appointments" className="text-sm font-medium text-primary-700 hover:underline">
            วันนี้
          </Link>
          <NewAppointmentPanel patients={patients} providers={providers} />
        </div>
      </div>

      {appointments.length > 0 ? (
        <TableShell>
          <thead>
            <tr>
              <Th>เวลา</Th>
              <Th>ผู้ป่วย</Th>
              <Th>ประเภท</Th>
              <Th>แพทย์/บุคลากร</Th>
              <Th>สถานะ</Th>
              <Th>เปลี่ยนสถานะ</Th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.id} className="hover:bg-gray-50/60">
                <Td className="whitespace-nowrap font-medium tabular-nums">
                  {formatTime(a.startTime)}
                  <span className="text-xs text-gray-400"> – {formatTime(a.endTime)}</span>
                </Td>
                <Td>
                  <Link
                    href={`/dashboard/patients/${a.patientId}`}
                    className="font-medium text-gray-900 hover:text-primary-700"
                  >
                    {a.patientName}
                  </Link>
                  <p className="text-xs text-gray-500">HN {a.patientHn}</p>
                </Td>
                <Td><AppointmentTypeBadge type={a.type} /></Td>
                <Td className="whitespace-nowrap text-gray-600">{a.providerName}</Td>
                <Td><StatusBadge status={a.status} /></Td>
                <Td><AppointmentStatusControl id={a.id} status={a.status} /></Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState message="ไม่มีนัดหมายตามเงื่อนไขที่เลือก" />
      )}
    </div>
  );
}
