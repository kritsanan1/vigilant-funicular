import Link from "next/link";
import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import { formatDate, formatDateTime } from "@/lib/format";
import { EmptyState, PageHeader, StatCard } from "../../components/ui";
import { TableShell, Td, Th } from "../../components/table";
import { NewEncounterPanel } from "../../components/new-encounter-panel";

/**
 * EMR list: most recent encounters first, with a "record encounter" panel
 * that can link today's unfinished appointments.
 */
export const dynamic = "force-dynamic";

export default async function EncountersPage() {
  const { clinic } = await getSession();

  const encounters = store.listEncounters(clinic.id);
  const providers = store.listProviders(clinic.id);
  const patients = store
    .listPatients(clinic.id)
    .map((p) => ({ id: p.id, hn: p.hn, thaiName: p.thaiName }));

  const today = new Date().toISOString().slice(0, 10);
  const linkable = store
    .listAppointments(clinic.id, { date: today })
    .filter((a) => a.status !== "COMPLETED" && a.status !== "CANCELLED")
    .map((a) => ({
      id: a.id,
      patientId: a.patientId,
      patientName: a.patientName,
      time: `${a.startTime.slice(11, 16)}UTC`,
    }));

  const rxCount = encounters.reduce((sum, e) => sum + e.prescriptions.length, 0);
  const followUps = encounters.filter((e) => e.followUpAt).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="การรักษา (EMR)"
        description={`บันทึกการรักษาล่าสุดของ ${clinic.thaiName} — วินิจฉัยตาม ICD-10`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="บันทึกการรักษา" value={String(encounters.length)} accent="primary" />
        <StatCard label="รายการสั่งยา" value={String(rxCount)} accent="emerald" />
        <StatCard label="นัดติดตามการรักษา" value={String(followUps)} accent="amber" />
      </div>

      <div className="flex justify-end">
        <NewEncounterPanel patients={patients} providers={providers} appointments={linkable} />
      </div>

      {encounters.length > 0 ? (
        <TableShell>
          <thead>
            <tr>
              <Th>วันที่</Th>
              <Th>ผู้ป่วย</Th>
              <Th>อาการสำคัญ</Th>
              <Th>ICD-10</Th>
              <Th>ยา</Th>
              <Th>ผู้ให้การรักษา</Th>
              <Th>นัดติดตาม</Th>
            </tr>
          </thead>
          <tbody>
            {encounters.map((e) => (
              <tr key={e.id} className="hover:bg-gray-50/60">
                <Td className="whitespace-nowrap text-gray-600 tabular-nums">
                  {formatDate(e.createdAt)}
                </Td>
                <Td>
                  <Link
                    href={`/dashboard/patients/${e.patientId}`}
                    className="font-medium text-gray-900 hover:text-primary-700"
                  >
                    {e.patientName}
                  </Link>
                  <p className="text-xs text-gray-500">HN {e.patientHn}</p>
                </Td>
                <Td className="max-w-64">
                  <p className="truncate text-gray-700" title={e.chiefComplaint}>
                    {e.chiefComplaint}
                  </p>
                  {e.diagnosisText ? (
                    <p className="truncate text-xs text-gray-500" title={e.diagnosisText}>
                      {e.diagnosisText}
                    </p>
                  ) : null}
                </Td>
                <Td>
                  <span className="rounded-md bg-primary-50 px-2 py-0.5 font-mono text-xs font-semibold text-primary-700">
                    {e.diagnosisCode}
                  </span>
                </Td>
                <Td className="tabular-nums text-gray-600">{e.prescriptions.length}</Td>
                <Td className="whitespace-nowrap text-gray-600">{e.providerName}</Td>
                <Td className="whitespace-nowrap text-gray-600">
                  {e.followUpAt ? formatDate(e.followUpAt) : "—"}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState message="ยังไม่มีบันทึกการรักษา — บันทึกครั้งแรกผ่านแผงด้านบน" />
      )}

      {encounters.length > 0 ? (
        <p className="text-xs text-gray-400">
          แสดง {encounters.length} รายการล่าสุด (เรียงจากใหม่ไปเก่า ณ {formatDateTime(new Date().toISOString())})
        </p>
      ) : null}
    </div>
  );
}
