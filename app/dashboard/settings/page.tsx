import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import { formatDateTime } from "@/lib/format";
import { CLINIC_PLAN_LABELS, STAFF_ROLE_LABELS } from "@/lib/labels";
import { Card, PageHeader } from "../../components/ui";
import { TableShell, Td, Th } from "../../components/table";

/**
 * Clinic settings: read-only tenant profile (edit flow is post-MVP),
 * staff directory and the PDPA audit trail (latest entries first).
 */
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { clinic, actor, demo } = await getSession();
  const providers = store.listProviders(clinic.id);
  const audit = store.listAudit(clinic.id, 30);

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตั้งค่าคลินิก"
        description={`ข้อมูลผู้เช่า (tenant) และบันทึกการตรวจสอบ — ${clinic.thaiName}`}
      />

      {demo ? (
        <p className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800">
          โหมดสาธิต: ข้อมูลถูกโหลดจาก seed ในหน่วยความจำ (รีเซ็ตเมื่อรีสตาร์ทเซิร์ฟเวอร์) —
          เชื่อมต่อ Clerk keys เพื่อเปิดใช้งานหลายคลินิกต่อหนึ่งบัญชี (multi-tenant)
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="ข้อมูลคลินิก">
          <dl className="space-y-3 text-sm">
            <Row label="ชื่อคลินิก" value={clinic.thaiName} />
            <Row label="ชื่ออังกฤษ" value={clinic.name} />
            <Row label="Slug" value={clinic.slug} />
            <Row label="ที่อยู่" value={clinic.address} />
            <Row label="โทรศัพท์" value={clinic.phone} />
            <Row label="อีเมล" value={clinic.email} />
            <Row label="เลขผู้เสียภาษี (VAT)" value={clinic.vatId} />
            <Row label="สกุลเงิน" value="THB (บาท) — VAT 7%" />
            <Row label="เขตเวลา" value={`${clinic.timezone} (แสดงผลเป็น UTC ในโหมดสาธิต)`} />
            <Row label="แผนบริการ" value={CLINIC_PLAN_LABELS[clinic.plan]} />
          </dl>
        </Card>

        <Card title="บุคลากรที่เข้าถึงได้">
          <TableShell className="border-0 shadow-none">
            <thead>
              <tr>
                <Th>ชื่อ</Th>
                <Th>บทบาท</Th>
                <Th>ความเชี่ยวชาญ</Th>
                <Th>ใบอนุญาต</Th>
              </tr>
            </thead>
            <tbody>
              {providers.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50/60">
                  <Td className="font-medium text-gray-900">{p.name}</Td>
                  <Td className="whitespace-nowrap text-gray-600">{STAFF_ROLE_LABELS[p.role]}</Td>
                  <Td className="text-gray-600">{p.specialty ?? "—"}</Td>
                  <Td className="font-mono text-xs text-gray-500">{p.licenseNo ?? "—"}</Td>
                </tr>
              ))}
              <tr className="bg-primary-50/40">
                <Td className="font-medium text-gray-900">
                  {actor.name} <span className="text-xs text-primary-700">(คุณ)</span>
                </Td>
                <Td className="whitespace-nowrap text-gray-600">{STAFF_ROLE_LABELS[actor.role]}</Td>
                <Td className="text-gray-400">—</Td>
                <Td className="text-gray-400">—</Td>
              </tr>
            </tbody>
          </TableShell>
        </Card>
      </div>

      <Card title="บันทึกการตรวจสอบ (Audit trail)" className="overflow-hidden p-0">
        <p className="border-b border-gray-100 px-5 py-3 text-xs text-gray-500">
          ทุกการเปลี่ยนแปลงข้อมูลผู้ป่วย นัดหมาย ใบแจ้งหนี้ และคลัง ถูกบันทึกตามข้อกำหนด PDPA —
          แสดง 30 รายการล่าสุด
        </p>
        {audit.length > 0 ? (
          <TableShell className="rounded-none border-0 shadow-none">
            <thead>
              <tr>
                <Th>เวลา</Th>
                <Th>ผู้ใช้</Th>
                <Th>การกระทำ</Th>
                <Th>รายละเอียด</Th>
              </tr>
            </thead>
            <tbody>
              {audit.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50/60">
                  <Td className="whitespace-nowrap text-xs text-gray-500 tabular-nums">
                    {formatDateTime(entry.at)}
                  </Td>
                  <Td className="whitespace-nowrap text-gray-700">{entry.actorName}</Td>
                  <Td>
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-medium text-gray-600">
                      {entry.action}
                    </span>
                  </Td>
                  <Td className="text-gray-600">{entry.summary}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-gray-500">ยังไม่มีบันทึกการตรวจสอบ</p>
        )}
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-36 shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-gray-900">{value}</dd>
    </div>
  );
}
