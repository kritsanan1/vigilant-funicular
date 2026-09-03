import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import type { InvoiceDetail } from "@/lib/domain/types";
import { formatDate, formatDateTime, formatTHB } from "@/lib/format";
import { Card, PageHeader } from "../../../components/ui";
import { TableShell, Td, Th } from "../../../components/table";
import { InvoiceStatusBadge, PaymentMethodBadge } from "../../../components/badges";
import { InvoiceActions } from "../../../components/invoice-actions";

/**
 * Invoice detail: tax-invoice style layout (clinic VAT header, line items,
 * subtotal / discount / VAT 7% / total) plus pay/void actions.
 */
export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { clinic } = await getSession();

  let invoice: InvoiceDetail;
  try {
    invoice = store.getInvoice(clinic.id, id);
  } catch {
    notFound();
  }

  const encounter = invoice.encounterId
    ? (() => {
        try {
          return store.getEncounter(clinic.id, invoice.encounterId);
        } catch {
          return undefined;
        }
      })()
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`ใบแจ้งหนี้ ${invoice.number}`}
        description={`ออกเมื่อ ${formatDateTime(invoice.issuedAt)} · กำหนดชำระ ${formatDate(invoice.dueAt)}`}
        actions={
          <Link href="/dashboard/billing" className="text-sm font-medium text-primary-700 hover:underline">
            ← ใบแจ้งหนี้ทั้งหมด
          </Link>
        }
      />

      {/* -- Tax-invoice header ------------------------------------------------ */}
      <Card className="!p-0">
        <div className="grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary-600 uppercase">
              ผู้ออกใบแจ้งหนี้
            </p>
            <p className="mt-2 font-semibold text-gray-900">{clinic.thaiName}</p>
            <p className="text-sm text-gray-600">{clinic.address}</p>
            <p className="text-sm text-gray-600">{clinic.phone}</p>
            <p className="mt-1 text-sm text-gray-600">
              เลขประจำตัวผู้เสียภาษี <span className="font-mono tabular-nums">{clinic.vatId}</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary-600 uppercase">ผู้ป่วย</p>
            <p className="mt-2 font-semibold text-gray-900">{invoice.patientName}</p>
            <p className="text-sm text-gray-600">HN {invoice.patientHn}</p>
            <p className="mt-3">
              <Link
                href={`/dashboard/patients/${invoice.patientId}`}
                className="text-sm font-medium text-primary-700 hover:underline"
              >
                ดูประวัติผู้ป่วย →
              </Link>
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-500">สถานะ</span>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
            {invoice.paymentMethod ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">ชำระผ่าน</span>
                <PaymentMethodBadge method={invoice.paymentMethod} />
              </div>
            ) : null}
            {invoice.paidAt ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">ชำระเมื่อ</span>
                <span className="font-medium text-gray-900">{formatDateTime(invoice.paidAt)}</span>
              </div>
            ) : null}
            {encounter ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">การรักษาที่เกี่ยวข้อง</span>
                <span className="font-mono text-xs font-semibold text-primary-700">
                  {encounter.diagnosisCode}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* -- Line items ----------------------------------------------------- */}
        <TableShell className="rounded-none border-0 border-t border-gray-200 shadow-none">
          <thead>
            <tr>
              <Th>รายการ</Th>
              <Th className="text-right">จำนวน</Th>
              <Th className="text-right">ราคา/หน่วย</Th>
              <Th className="text-right">จำนวนเงิน</Th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, index) => (
              <tr key={index}>
                <Td className="text-gray-800">{item.description}</Td>
                <Td className="text-right tabular-nums text-gray-600">{item.quantity}</Td>
                <Td className="text-right tabular-nums text-gray-600">{formatTHB(item.unitPrice, 2)}</Td>
                <Td className="text-right font-medium tabular-nums">
                  {formatTHB(item.quantity * item.unitPrice, 2)}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>

        {/* -- Totals ----------------------------------------------------------- */}
        <div className="flex justify-end border-t border-gray-200 p-6">
          <dl className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <dt>ยอดรวมก่อนส่วนลด</dt>
              <dd className="tabular-nums">{formatTHB(invoice.subtotal, 2)}</dd>
            </div>
            <div className="flex justify-between text-gray-600">
              <dt>ส่วนลด</dt>
              <dd className="tabular-nums">−{formatTHB(invoice.discount, 2)}</dd>
            </div>
            <div className="flex justify-between text-gray-600">
              <dt>VAT {(invoice.vatRate * 100).toFixed(0)}%</dt>
              <dd className="tabular-nums">{formatTHB(invoice.vatAmount, 2)}</dd>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-semibold text-gray-900">
              <dt>ยอดชำระทั้งสิ้น</dt>
              <dd className="tabular-nums">{formatTHB(invoice.total, 2)}</dd>
            </div>
          </dl>
        </div>
      </Card>

      {/* -- Actions ------------------------------------------------------------- */}
      <Card title="ดำเนินการ">
        <InvoiceActions id={invoice.id} status={invoice.status} />
        <p className="mt-3 text-xs text-gray-500">
          การชำระเงินและการยกเลิกถูกบันทึกใน Audit trail พร้อมชื่อผู้ใช้และเวลา (PDPA)
        </p>
      </Card>
    </div>
  );
}
