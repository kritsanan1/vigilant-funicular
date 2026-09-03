import { store } from "@/lib/domain/store";
import type { PayInvoiceInput } from "@/lib/domain/store";
import { expectObject, jsonOk, readJson, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";
import { requiredEnum } from "@/lib/validate";
import { PAYMENT_METHODS } from "@/lib/labels";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/invoices/[id]/pay — mark an ISSUED/OVERDUE invoice as PAID with
 * the chosen payment method. Already-paid or void invoices → 409.
 */
export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const input: PayInvoiceInput = {
      paymentMethod: requiredEnum(body, "paymentMethod", PAYMENT_METHODS),
    };
    return jsonOk(store.markInvoicePaid(session.clinic.id, id, input, session.actor));
  }, session);
}
