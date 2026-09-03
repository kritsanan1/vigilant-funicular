import { store } from "@/lib/domain/store";
import { jsonOk, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

/** GET /api/invoices/[id] — invoice detail (tax-invoice view data). */
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const session = await getSession();
  return withApi("read", async () => {
    return jsonOk(store.getInvoice(session.clinic.id, id));
  }, session);
}
