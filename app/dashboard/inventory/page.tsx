import { getSession } from "@/lib/session";
import { store } from "@/lib/domain/store";
import { formatDate, formatTHB } from "@/lib/format";
import { INVENTORY_CATEGORIES, INVENTORY_CATEGORY_LABELS } from "@/lib/labels";
import { EmptyState, PageHeader, StatCard } from "../../components/ui";
import { CategoryBadge } from "../../components/badges";
import { StockAdjustControl } from "../../components/stock-adjust-control";
import { CONTROL_CLASS, PRIMARY_BUTTON_CLASS } from "../../components/control-styles";
import { cn } from "@/lib/cn";

/**
 * Inventory: category filter (GET form), low-stock highlighting and the
 * stock-adjust control (absolute quantity input — see control docs).
 */
export const dynamic = "force-dynamic";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { clinic } = await getSession();
  const sp = await searchParams;
  const category =
    typeof sp.category === "string" && (INVENTORY_CATEGORIES as readonly string[]).includes(sp.category)
      ? (sp.category as (typeof INVENTORY_CATEGORIES)[number])
      : undefined;

  const items = store.listInventory(clinic.id, category);
  const all = store.listInventory(clinic.id);
  const lowStock = all.filter((i) => i.quantity <= i.reorderLevel);
  const stockValue = all.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
  const nowMs = new Date().getTime();
  const expiringSoon = all.filter(
    (i) =>
      i.expiryDate &&
      new Date(i.expiryDate).getTime() - nowMs < 90 * 86_400_000 &&
      new Date(i.expiryDate).getTime() > nowMs,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="คลังยา / เวชภัณฑ์"
        description={`จัดการสต๊อกของ ${clinic.thaiName} — แจ้งเตือนเมื่อต่ำกว่าระดับสั่งซื้อ`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="รายการทั้งหมด" value={String(all.length)} accent="primary" />
        <StatCard label="ใกล้หมดคลัง" value={`${lowStock.length} รายการ`} accent={lowStock.length > 0 ? "rose" : "emerald"} />
        <StatCard label="มูลค่าคงคลัง" value={formatTHB(stockValue)} hint="ตามต้นทุนต่อหน่วย" accent="slate" />
      </div>

      {expiringSoon.length > 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          ⚠️ มี {expiringSoon.length} รายการที่จะหมดอายุภายใน 90 วัน:{" "}
          {expiringSoon.map((i) => `${i.name} (${formatDate(i.expiryDate!)})`).join(" · ")}
        </p>
      ) : null}

      <form action="/dashboard/inventory" method="get" className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor="inv-cat" className="block text-sm font-medium text-gray-700">
            หมวดหมู่
          </label>
          <select id="inv-cat" name="category" defaultValue={category ?? ""} className={CONTROL_CLASS}>
            <option value="">ทุกหมวดหมู่</option>
            {INVENTORY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {INVENTORY_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={PRIMARY_BUTTON_CLASS}>
          แสดง
        </button>
      </form>

      {items.length > 0 ? (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                "rounded-xl border bg-white p-5 shadow-xs",
                item.quantity <= item.reorderLevel ? "border-rose-200" : "border-gray-200",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-gray-900">{item.name}</h2>
                    <CategoryBadge category={item.category} />
                    {item.quantity <= item.reorderLevel ? (
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                        ใกล้หมดคลัง
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {item.lotNumber ? `Lot ${item.lotNumber} · ` : ""}
                    {item.expiryDate ? `หมดอายุ ${formatDate(item.expiryDate)} · ` : ""}
                    ต้นทุน {formatTHB(item.unitCost, 2)}/{item.unit} · อัปเดต {formatDate(item.updatedAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={cn(
                      "text-2xl font-bold tabular-nums",
                      item.quantity <= item.reorderLevel ? "text-rose-600" : "text-gray-900",
                    )}
                  >
                    {item.quantity}
                    <span className="ml-1 text-sm font-medium text-gray-500">{item.unit}</span>
                  </p>
                  <p className="text-xs text-gray-400">ระดับสั่งซื้อใหม่ {item.reorderLevel}</p>
                </div>
              </div>
              <div className="mt-4 border-t border-gray-100 pt-4">
                <StockAdjustControl id={item.id} quantity={item.quantity} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message={category ? "ไม่พบรายการในหมวดหมู่นี้" : "ยังไม่มีรายการในคลัง"} />
      )}
    </div>
  );
}
