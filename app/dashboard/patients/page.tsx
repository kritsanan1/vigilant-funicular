import Link from "next/link";
import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import { calcAge, formatDate, maskThaiId } from "@/lib/format";
import { GENDER_LABELS } from "@/lib/labels";
import { EmptyState, PageHeader } from "../../components/ui";
import { TableShell, Td, Th } from "../../components/table";
import { NewPatientPanel } from "../../components/new-patient-panel";
import { CONTROL_CLASS, PRIMARY_BUTTON_CLASS } from "../../components/control-styles";

/**
 * Patient registry: search + archived toggle are plain GET-form filters (no
 * client JS needed). Thai national ids are masked per PDPA data minimisation.
 */
export const dynamic = "force-dynamic";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { clinic } = await getSession();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const includeArchived = sp.archived === "1";

  const patients = store.listPatients(clinic.id, {
    search: q || undefined,
    includeArchived,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="ทะเบียนผู้ป่วย"
        description={`${clinic.thaiName} · ${patients.length} รายการ${
          q ? ` (ผลการค้นหา “${q}”)` : ""
        }`}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <form
          action="/dashboard/patients"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="patient-q"
              className="block text-sm font-medium text-gray-700"
            >
              ค้นหา
            </label>
            <input
              id="patient-q"
              name="q"
              defaultValue={q}
              placeholder="ชื่อ-สกุล / HN / เบอร์โทรศัพท์"
              className={`${CONTROL_CLASS} sm:w-72`}
            />
          </div>
          <label className="flex items-center gap-2 pb-2.5 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              name="archived"
              value="1"
              defaultChecked={includeArchived}
              className="size-4 rounded border-gray-300 text-primary-600"
            />
            แสดงรายชื่อที่จัดเก็บแล้ว
          </label>
          <button type="submit" className={PRIMARY_BUTTON_CLASS}>
            ค้นหา
          </button>
        </form>
        <NewPatientPanel />
      </div>

      {patients.length > 0 ? (
        <TableShell>
          <thead>
            <tr>
              <Th>HN</Th>
              <Th>ชื่อ-สกุล</Th>
              <Th>เพศ</Th>
              <Th>อายุ</Th>
              <Th>โทรศัพท์</Th>
              <Th>บัตรประชาชน</Th>
              <Th>ลงทะเบียน</Th>
              <Th>สถานะ</Th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} className={p.archived ? "bg-gray-50/60" : "hover:bg-gray-50/60"}>
                <Td className="font-mono text-xs whitespace-nowrap text-gray-500">{p.hn}</Td>
                <Td>
                  <Link
                    href={`/dashboard/patients/${p.id}`}
                    className="font-medium text-gray-900 hover:text-primary-700"
                  >
                    {p.thaiName}
                  </Link>
                  {p.englishName ? (
                    <p className="text-xs text-gray-500">{p.englishName}</p>
                  ) : null}
                </Td>
                <Td className="whitespace-nowrap text-gray-600">{GENDER_LABELS[p.gender]}</Td>
                <Td className="tabular-nums whitespace-nowrap text-gray-600">
                  {calcAge(p.dateOfBirth)} ปี
                </Td>
                <Td className="tabular-nums whitespace-nowrap text-gray-600">{p.phone}</Td>
                <Td className="font-mono text-xs whitespace-nowrap text-gray-500">
                  {maskThaiId(p.thaiId)}
                </Td>
                <Td className="whitespace-nowrap text-gray-600">{formatDate(p.createdAt)}</Td>
                <Td className="whitespace-nowrap">
                  {p.archived ? (
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500">
                      จัดเก็บแล้ว
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      ใช้งาน
                    </span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState message={q ? "ไม่พบผู้ป่วยตามเงื่อนไขการค้นหา" : "ยังไม่มีผู้ป่วยในทะเบียน"} />
      )}
    </div>
  );
}
