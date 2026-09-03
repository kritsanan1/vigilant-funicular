import { store } from "@/lib/domain/store";
import type { InventoryCategory } from "@/lib/domain/types";
import { jsonOk, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { INVENTORY_CATEGORIES } from "@/lib/labels";

/** GET /api/inventory?category= — sorted by Thai name. */
export async function GET(request: Request) {
  const session = await getSession();
  return withApi("read", async () => {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const items = store.listInventory(
      session.clinic.id,
      category && (INVENTORY_CATEGORIES as readonly string[]).includes(category)
        ? (category as InventoryCategory)
        : undefined,
    );
    return jsonOk(items);
  }, session);
}
