import Link from "next/link";
import { Card, EmptyState, PageHeader, StatCard } from "../components/ui";
import { RevenueChart, StatusMixChart } from "../components/charts";
import { StatusBadge, AppointmentTypeBadge } from "../components/badges";
import { TableShell, Td, Th } from "../components/table";
import { store } from "@/lib/domain/store";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/labels";
import { formatTHB, formatTime, todayIsoDate } from "@/lib/format";
import { getSession } from "@/lib/session";

/**
 * Dashboard overview: KPIs + today's schedule + revenue/status charts +
 * low-stock alerts. Rendered per-request because every number depends on
 * "now" relative to the seeded clinic-local times.
 */
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { clinic, actor } = await getSession();
  const stats = store.getDashboardStats(clinic.id);
  const todaysAppointments = store
    .listAppointments(clinic.id, { date: todayIsoDate() })
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`สวัสดีตอนเช้า คุณ${actor.name.split(" ")[0]}`}
        description={`ภาพรวม ${clinic.thaiName} วันนี้ · ${todaysAppointments.length} นัดหมาย`}
        actions={
          <Link
            href="/dashboard/appointments"
            className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-700"
          >
            ดูตารางนัดหมาย
          </Link>
        }
      />

      {/* -- KPI row -------------------------------------------------------- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="นัดหมายวันนี้"
          value={String(stats.todayAppointments)}
          hint={`${stats.activePatients} ผู้ป่วยลงทะเบียน`}
          accent="primary"
        />
        <StatCard
          label="รายได้เดือนนี้"
          value={formatTHB(stats.revenueThisMonth)}
          hint="รวมใบแจ้งหนี้ที่ชำระแล้ว (VAT รวม)"
          accent="emerald"
        />
        <StatCard
          label="ยอดค้างชำระ"
          value={formatTHB(stats.outstandingAmount)}
          hint={`${stats.overdueCount} ใบเกินกำหนด`}
          accent="amber"
        />
        <StatCard
          label="ผู้ป่วยใหม่เดือนนี้"
          value={String(stats.newPatientsThisMonth)}
          hint="ลงทะเบียนภายในเดือนปัจจุบัน"
          accent="slate"
        />
      </div>

      {/* -- Charts row ------------------------------------------------------ */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="รายได้ย้อนหลัง 14 วัน" className="lg:col-span-2">
          <RevenueChart data={stats.revenueByDay} />
        </Card>
        <Card title="สัดส่วนสถานะนัดหมาย (ทุกช่วงเวลา)">
          {stats.appointmentMix.length > 0 ? (
            <StatusMixChart
              data={stats.appointmentMix}
              labels={APPOINTMENT_STATUS_LABELS}
            />
          ) : (
            <EmptyState message="ยังไม่มีข้อมูลนัดหมาย" />
          )}
        </Card>
      </div>

      {/* -- Today schedule + insights --------------------------------------- */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          title="นัดหมายถัดไปวันนี้"
          className="lg:col-span-2 overflow-hidden p-0"
        >
          {todaysAppointments.length > 0 ? (
            <TableShell className="border-0 shadow-none">
              <thead>
                <tr>
                  <Th>เวลา</Th>
                  <Th>ผู้ป่วย</Th>
                  <Th>ประเภท</Th>
                  <Th>แพทย์</Th>
                  <Th className="text-right">สถานะ</Th>
                </tr>
              </thead>
              <tbody>
                {todaysAppointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-gray-50/60">
                    <Td className="font-medium tabular-nums">
                      {formatTime(appt.startTime)}
                    </Td>
                    <Td>
                      <Link
                        href={`/dashboard/patients/${appt.patientId}`}
                        className="font-medium text-gray-900 hover:text-primary-700"
                      >
                        {appt.patientName}
                      </Link>
                      <p className="text-xs text-gray-500">HN {appt.patientHn}</p>
                    </Td>
                    <Td>
                      <AppointmentTypeBadge type={appt.type} />
                    </Td>
                    <Td className="text-gray-600">{appt.providerName}</Td>
                    <Td className="text-right">
                      <StatusBadge status={appt.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          ) : (
            <div className="p-5">
              <EmptyState message="ไม่มีนัดหมายสำหรับวันนี้" />
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="การวินิจฉัยบ่อย (Top 5)">
            {stats.topDiagnoses.length > 0 ? (
              <ul className="space-y-3">
                {stats.topDiagnoses.map((dx) => (
                  <li key={dx.code} className="flex items-center gap-3 text-sm">
                    <span className="rounded-md bg-primary-50 px-2 py-0.5 font-mono text-xs font-semibold text-primary-700">
                      {dx.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-gray-600">
                      {dx.text}
                    </span>
                    <span className="font-medium text-gray-900 tabular-nums">
                      {dx.count}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState message="ยังไม่มีข้อมูลการรักษา" />
            )}
          </Card>

          <Card title="สินค้าใกล้หมดคลัง">
            {stats.lowStock.length > 0 ? (
              <ul className="space-y-3">
                {stats.lowStock.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 text-sm">
                    <span className="min-w-0 flex-1 truncate font-medium text-gray-900">
                      {item.name}
                    </span>
                    <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 tabular-nums">
                      {item.quantity}/{item.reorderLevel} {item.unit}
                    </span>
                  </li>
                ))}
                <li>
                  <Link
                    href="/dashboard/inventory"
                    className="text-sm font-medium text-primary-700 hover:underline"
                  >
                    จัดการคลัง →
                  </Link>
                </li>
              </ul>
            ) : (
              <EmptyState message="ทุกรายการอยู่ในระดับปกติ" />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
