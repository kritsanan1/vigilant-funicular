import { NextResponse } from "next/server";
import { CLERK_CLIENT_ENABLED } from "@/lib/clerk";

/**
 * Liveness/readiness probe (used by CI smoke tests and container
 * orchestration in the deployment pipeline). Intentionally session-free and
 * unthrottled so it works before any auth is configured.
 */
export function GET() {
  return NextResponse.json({
    ok: true,
    data: {
      status: "ok",
      service: "clinicflow",
      time: new Date().toISOString(),
      authMode: CLERK_CLIENT_ENABLED ? "clerk" : "demo",
    },
  });
}
