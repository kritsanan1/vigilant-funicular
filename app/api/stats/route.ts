import { store } from "@/lib/domain/store";
import { jsonOk, withApi } from "@/lib/api";
import { getSession } from "@/lib/session";

/** GET /api/stats — dashboard KPIs + chart series for the tenant clinic. */
export async function GET() {
  const session = await getSession();
  return withApi("read", async () => {
    return jsonOk(store.getDashboardStats(session.clinic.id));
  }, session);
}
