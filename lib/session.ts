/**
 * Request-scoped session: resolves the acting user + tenant clinic.
 *
 * Production: the user signs in with Clerk and their active Clerk
 * Organization maps 1:1 to a clinic tenant (lib/domain/store.ts keeps
 * `clinic.clerkOrgId`). When the app is built without Clerk keys (demo
 * mode — see lib/clerk.ts) we fall back to a seeded demo session so the
 * whole SaaS is browsable without credentials.
 */
import { CLERK_CLIENT_ENABLED } from "./clerk";
import { store } from "./domain/store";
import type { Actor, Clinic } from "./domain/types";

/** Default tenant used in demo mode. */
export const DEMO_CLINIC_SLUG = "sukhumvit";

/** Demo actor shown in the topbar (in production this is the Clerk user). */
const DEMO_ACTOR: Actor = {
  id: "user_demo",
  name: "พญ.อริสา เชนวานิช",
  role: "ADMIN",
};

export interface Session {
  /** Tenant the request operates on. */
  clinic: Clinic;
  /** Acting user (Clerk user or demo actor). */
  actor: Actor;
  /** True when running without Clerk credentials. */
  demo: boolean;
}

export async function getSession(): Promise<Session> {
  if (CLERK_CLIENT_ENABLED) {
    try {
      const { auth, currentUser } = await import("@clerk/nextjs/server");
      const { userId, orgId } = await auth();
      if (userId) {
        const user = await currentUser();
        const name = user
          ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
            (user.username ?? "")
          : "";
        const clinic = orgId ? store.getClinicByClerkOrgId(orgId) : undefined;
        return {
          clinic: clinic ?? store.getClinicBySlug(DEMO_CLINIC_SLUG),
          actor: { id: userId, name: name || "Clinic staff", role: "ADMIN" },
          demo: false,
        };
      }
    } catch {
      // Clerk keys present but no user / middleware context — fall through
      // to demo session so pages still render (sign-in is still enforced on
      // protected routes in production via auth.protect()).
    }
  }

  return {
    clinic: store.getClinicBySlug(DEMO_CLINIC_SLUG),
    actor: DEMO_ACTOR,
    demo: true,
  };
}
