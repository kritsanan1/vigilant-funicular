import { store } from "@/lib/domain/store";
import type { AdjustInventoryInput } from "@/lib/domain/store";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { optionalString, requiredNumber } from "@/lib/validate";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH /api/inventory/[id] — set the ABSOLUTE on-hand quantity (not a delta)
 * with an optional reason, audit-logged for the PDPA trail.
 */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const input: AdjustInventoryInput = {
      quantity: requiredNumber(body, "quantity"),
      reason: optionalString(body, "reason"),
    };
    return jsonOk(store.adjustInventory(session.clinic.id, id, input, session.actor));
  }, session);
}
