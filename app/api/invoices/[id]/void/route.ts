import { store } from "@/lib/domain/store";
import { jsonOk, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/invoices/[id]/void — void an unpaid invoice (PAID → 409).
 * No body required.
 */
export async function POST(_request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("write", async () => {
    return jsonOk(store.voidInvoice(session.clinic.id, id, session.actor));
  }, session);
}
