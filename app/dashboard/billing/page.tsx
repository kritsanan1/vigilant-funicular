import Link from "next/link";
import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import { formatDate, formatTHB } from "@/lib/format";
import { INVOICE_STATUSES, INVOICE_STATUS_LABELS } from "@/lib/labels";
import { EmptyState, PageHeader, StatCard } from "../../components/ui";
import { TableShell, Td, Th } from "../../components/table";
import { InvoiceStatusBadge, PaymentMethodBadge } from "../../components/badges";
import { NewInvoicePanel } from "../../components/new-invoice-panel";
import { CONTROL_CLASS, PRIMARY_BUTTON_CLASS } from "../../components/control-styles";

/**
 * Billing list: status filter (GET form) + KPIs computed from the invoice
 * list, with links to the invoice detail (tax-invoice style) view.
 */
export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { clinic } = await getSession();
  const sp = await searchParams;
  const status =
    typeof sp.status === "string" && (INVOICE_STATUSES as readonly string[]).includes(sp.status)
      ? (sp.status as (typeof INVOICE_STATUSES)[number])
      : undefined;

  const invoices = store.listInvoices(clinic.id, { status });
  const all = store.listInvoices(clinic.id);

  const outstanding = all
    .filter((i) => i.status === "ISSUED" || i.status === "OVERDUE" || i.status === "PARTIALLY_PAID")
    .reduce((sum, i) => sum + i.total, 0);
  const paidThisMonth = all
    .filter((i) => i.status === "PAID" && i.paidAt && i.paidAt.slice(0, 7) === new Date().toISOString().slice(0, 7))
    .reduce((sum, i) => sum + i.total, 0);
  const overdue = all.filter((i) => i.status === "OVERDUE").length;

  const patients = store.listPatients(clinic.id).map((p) => ({
    id: p.id,
    hn: p.hn,
    thaiName: p.thaiName,
  }));
  const encounters = store.listEncounters(clinic.id).map((e) => ({
    id: e.id,
    patientId: e.patientId,
    label: `${formatDate(e.createdAt)} · ${e.diagnosisCode} · ${e.patientName}`,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="ใบแจ้งหนี้ / การเงิน"
        description={`คำนวณ VAT 7% อัตโนมัติ · เลขผู้เสียภาษี ${clinic.vatId}`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="รับชำระแล้ว (เดือนนี้)" value={formatTHB(paidThisMonth)} accent="emerald" />
        <StatCard label="ยอดค้างชำระ" value={formatTHB(outstanding)} accent="amber" />
        <StatCard label="เกินกำหนดชำระ" value={`${overdue} ใบ`} accent="rose" />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <form action="/dashboard/billing" method="get" className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <label htmlFor="inv-status" className="block text-sm font-medium text-gray-700">
              สถานะ
            </label>
            <select id="inv-status" name="status" defaultValue={status ?? ""} className={CONTROL_CLASS}>
              <option value="">ทุกสถานะ</option>
              {INVOICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {INVOICE_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={PRIMARY_BUTTON_CLASS}>
            แสดง
          </button>
        </form>
        <NewInvoicePanel patients={patients} encounters={encounters} />
      </div>

      {invoices.length > 0 ? (
        <TableShell>
          <thead>
            <tr>
              <Th>เลขที่ใบแจ้งหนี้</Th>
              <Th>ผู้ป่วย</Th>
              <Th>รายการ</Th>
              <Th className="text-right">ยอดรวม</Th>
              <Th>สถานะ</Th>
              <Th>ชำระผ่าน</Th>
              <Th>ออกเมื่อ</Th>
              <Th>กำหนดชำระ</Th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-gray-50/60">
                <Td className="whitespace-nowrap">
                  <Link
                    href={`/dashboard/billing/${inv.id}`}
                    className="font-mono text-xs font-semibold text-primary-700 hover:underline"
                  >
                    {inv.number}
                  </Link>
                </Td>
                <Td>
                  <Link
                    href={`/dashboard/patients/${inv.patientId}`}
                    className="font-medium text-gray-900 hover:text-primary-700"
                  >
                    {inv.patientName}
                  </Link>
                  <p className="text-xs text-gray-500">HN {inv.patientHn}</p>
                </Td>
                <Td className="tabular-nums text-gray-600">{inv.items.length}</Td>
                <Td className="text-right font-semibold tabular-nums whitespace-nowrap">
                  {formatTHB(inv.total, 2)}
                </Td>
                <Td><InvoiceStatusBadge status={inv.status} /></Td>
                <Td>{inv.paymentMethod ? <PaymentMethodBadge method={inv.paymentMethod} /> : <span className="text-gray-400">—</span>}</Td>
                <Td className="whitespace-nowrap text-gray-600">{formatDate(inv.issuedAt)}</Td>
                <Td className="whitespace-nowrap text-gray-600">{formatDate(inv.dueAt)}</Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      ) : (
        <EmptyState message={status ? "ไม่พบใบแจ้งหนี้ตามสถานะที่เลือก" : "ยังไม่มีใบแจ้งหนี้"} />
      )}
    </div>
  );
}
