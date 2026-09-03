import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import type { Patient } from "@/lib/domain/types";
import { calcAge, formatDate, formatDateTime, formatTHB, maskThaiId } from "@/lib/format";
import {
  BLOOD_TYPE_LABELS,
  CONSENT_CHANNEL_LABELS,
  GENDER_LABELS,
  STAFF_ROLE_LABELS,
} from "@/lib/labels";
import { Card, EmptyState, PageHeader, StatCard } from "../../../components/ui";
import { TableShell, Td, Th } from "../../../components/table";
import { StatusBadge, AppointmentTypeBadge, InvoiceStatusBadge } from "../../../components/badges";
import { NewAppointmentPanel } from "../../../components/new-appointment-panel";
import { NewEncounterPanel } from "../../../components/new-encounter-panel";
import { NewInvoicePanel } from "../../../components/new-invoice-panel";
import { PatientArchiveControl } from "../../../components/patient-archive-control";

/** Patient chart: profile + PDPA consent, appointment/encounter history, billing. */
export const dynamic = "force-dynamic";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { clinic } = await getSession();

  let patient: Patient;
  try {
    patient = store.getPatient(clinic.id, id);
  } catch {
    notFound();
  }

  const [appointments, encounters, invoices, providers] = await Promise.all([
    Promise.resolve(store.listAppointments(clinic.id, { patientId: patient.id })),
    Promise.resolve(store.listEncounters(clinic.id, patient.id)),
    Promise.resolve(store.listInvoices(clinic.id, { patientId: patient.id })),
    Promise.resolve(store.listProviders(clinic.id)),
  ]);

  const outstanding = invoices
    .filter((inv) => inv.status === "ISSUED" || inv.status === "OVERDUE")
    .reduce((sum, inv) => sum + inv.total, 0);

  const patientOptions = [{ id: patient.id, hn: patient.hn, thaiName: patient.thaiName }];
  const linkableAppointments = appointments
    .filter((a) => a.status !== "COMPLETED" && a.status !== "CANCELLED")
    .map((a) => ({
      id: a.id,
      patientId: a.patientId,
      patientName: a.patientName,
      time: `${formatDate(a.startTime)} ${a.startTime.slice(11, 16)}UTC`,
    }));
  const encounterOptions = encounters.map((e) => ({
    id: e.id,
    patientId: e.patientId,
    label: `${formatDate(e.createdAt)} · ${e.diagnosisCode}`,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={patient.thaiName}
        description={`HN ${patient.hn}${patient.englishName ? ` · ${patient.englishName}` : ""}`}
        actions={<Link href="/dashboard/patients" className="text-sm font-medium text-primary-700 hover:underline">← ทะเบียนผู้ป่วย</Link>}
      />

      {patient.archived ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          ประวัตินี้ถูกจัดเก็บ (archive) — ยังคงเก็บรักษาไว้ตามนโยบาย PDPA
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="อายุ" value={`${calcAge(patient.dateOfBirth)} ปี`} hint={`เกิด ${formatDate(patient.dateOfBirth)}`} accent="slate" />
        <StatCard label="นัดหมายทั้งหมด" value={String(appointments.length)} hint="ทุกสถานะ" accent="primary" />
        <StatCard label="การรักษา (EMR)" value={String(encounters.length)} hint="บันทึกการรักษา" accent="emerald" />
        <StatCard label="ยอดค้างชำระ" value={formatTHB(outstanding)} hint="ใบแจ้งหนี้ที่ยังไม่ชำระ" accent="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* -- Profile ------------------------------------------------------- */}
        <Card title="ข้อมูลผู้ป่วย" className="lg:col-span-1">
          <dl className="space-y-3 text-sm">
            <Row label="เพศ" value={GENDER_LABELS[patient.gender]} />
            <Row label="หมู่เลือด" value={patient.bloodType ? BLOOD_TYPE_LABELS[patient.bloodType] : "—"} />
            <Row label="โทรศัพท์" value={patient.phone} />
            <Row label="อีเมล" value={patient.email ?? "—"} />
            <Row label="บัตรประชาชน" value={maskThaiId(patient.thaiId)} />
            <Row label="แพ้ยา" value={patient.allergies.length > 0 ? patient.allergies.join(", ") : "ไม่มี"} />
            <Row label="โรคเรื้อรัง" value={patient.chronicConditions.length > 0 ? patient.chronicConditions.join(", ") : "ไม่มี"} />
            <Row label="หมายเหตุ" value={patient.notes ?? "—"} />
            <Row label="ลงทะเบียน" value={formatDate(patient.createdAt)} />
          </dl>
        </Card>

        {/* -- PDPA consent -------------------------------------------------- */}
        <Card title="ความยินยอม PDPA">
          <dl className="space-y-3 text-sm">
            <Row
              label="การติดต่อ/การตลาด"
              value={
                patient.pdpaConsent.marketing
                  ? "ยินยอมให้ติดต่อได้"
                  : "ไม่ยินยอมให้ติดต่อ"
              }
            />
            <Row label="ช่องทางที่ยินยอม" value={CONSENT_CHANNEL_LABELS[patient.pdpaConsent.channel]} />
            <Row label="วันที่บันทึกความยินยอม" value={formatDateTime(patient.pdpaConsent.consentedAt)} />
          </dl>
          <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-xs leading-relaxed text-gray-500">
            ข้อมูลส่วนบุคคลถูกเก็บตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล (PDPA) —
            เลขบัตรประชาชนถูกปิดบังในมุมมองรายการ และทุกการแก้ไขมีบันทึกตรวจสอบย้อนหลัง
          </p>
        </Card>

        {/* -- Actions ------------------------------------------------------- */}
        <Card title="การดำเนินการ">
          <div className="flex flex-col gap-3">
            <NewAppointmentPanel patients={patientOptions} providers={providers} defaultPatientId={patient.id} />
            <NewEncounterPanel
              patients={patientOptions}
              providers={providers}
              appointments={linkableAppointments}
              defaultPatientId={patient.id}
            />
            <NewInvoicePanel
              patients={patientOptions}
              encounters={encounterOptions}
              defaultPatientId={patient.id}
            />
            <PatientArchiveControl id={patient.id} archived={patient.archived} />
          </div>
        </Card>
      </div>

      {/* -- Appointment history ------------------------------------------- */}
      <Card title="ประวัตินัดหมาย" className="overflow-hidden p-0">
        {appointments.length > 0 ? (
          <TableShell className="border-0 shadow-none">
            <thead>
              <tr>
                <Th>วันที่/เวลา</Th>
                <Th>ประเภท</Th>
                <Th>แพทย์</Th>
                <Th>หมายเหตุ</Th>
                <Th className="text-right">สถานะ</Th>
              </tr>
            </thead>
            <tbody>
              {[...appointments].reverse().map((a) => (
                <tr key={a.id} className="hover:bg-gray-50/60">
                  <Td className="whitespace-nowrap">
                    <span className="font-medium">{formatDate(a.startTime)}</span>{" "}
                    <span className="tabular-nums text-gray-500">{a.startTime.slice(11, 16)}UTC</span>
                  </Td>
                  <Td><AppointmentTypeBadge type={a.type} /></Td>
                  <Td className="whitespace-nowrap text-gray-600">
                    {a.providerName} · {STAFF_ROLE_LABELS[providers.find((p) => p.id === a.providerId)?.role ?? "DOCTOR"]}
                  </Td>
                  <Td className="text-gray-600">{a.notes ?? "—"}</Td>
                  <Td className="text-right"><StatusBadge status={a.status} /></Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : (
          <div className="p-5"><EmptyState message="ยังไม่มีประวัตินัดหมาย" /></div>
        )}
      </Card>

      {/* -- EMR history ----------------------------------------------------- */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="ประวัติการรักษา (EMR)">
          {encounters.length > 0 ? (
            <ol className="space-y-4">
              {encounters.map((e) => (
                <li key={e.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-primary-700">{e.diagnosisCode}</span>
                    <span className="text-xs text-gray-500">{formatDateTime(e.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">{e.chiefComplaint}</p>
                  {e.diagnosisText ? <p className="text-sm text-gray-600">{e.diagnosisText}</p> : null}
                  <p className="mt-2 text-sm text-gray-600">การรักษา: {e.treatment}</p>
                  {e.prescriptions.length > 0 ? (
                    <ul className="mt-2 space-y-1 text-xs text-gray-600">
                      {e.prescriptions.map((rx, i) => (
                        <li key={i}>💊 {rx.drug} · {rx.dosage} · {rx.frequency} · {rx.durationDays} วัน</li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="mt-2 text-xs text-gray-500">โดย {e.providerName}</p>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState message="ยังไม่มีบันทึกการรักษา" />
          )}
        </Card>

        <Card title="ใบแจ้งหนี้">
          {invoices.length > 0 ? (
            <TableShell className="border-0 shadow-none">
              <thead>
                <tr>
                  <Th>เลขที่</Th>
                  <Th>ยอดรวม</Th>
                  <Th>สถานะ</Th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50/60">
                    <Td>
                      <Link
                        href={`/dashboard/billing/${inv.id}`}
                        className="font-mono text-xs font-medium text-primary-700 hover:underline"
                      >
                        {inv.number}
                      </Link>
                      <p className="text-xs text-gray-500">{formatDate(inv.issuedAt)}</p>
                    </Td>
                    <Td className="tabular-nums font-medium">{formatTHB(inv.total, 2)}</Td>
                    <Td><InvoiceStatusBadge status={inv.status} /></Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          ) : (
            <EmptyState message="ยังไม่มีใบแจ้งหนี้" />
          )}
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-32 shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-gray-900">{value}</dd>
    </div>
  );
}
