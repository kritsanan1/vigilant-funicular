/**
 * Dashboard shell: sticky topbar (tenant + actor from the session) and the
 * sidebar navigation. Server component — the session (Clerk org → clinic, or
 * the seeded demo tenant) is resolved once per request here.
 */
import { CLINIC_PLAN_LABELS, STAFF_ROLE_LABELS } from "@/lib/labels";
import { getSession } from "@/lib/session";
import { SidebarNav } from "../components/sidebar-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { clinic, actor, demo } = await getSession();

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-sm font-bold text-white"
            >
              CF
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-gray-900">
                {clinic.thaiName}
              </p>
              <p className="text-xs text-gray-500">
                ClinicFlow · แผน{CLINIC_PLAN_LABELS[clinic.plan]}
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3">
            {demo ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                โหมดสาธิต
              </span>
            ) : null}
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium text-gray-900">{actor.name}</p>
              <p className="text-xs text-gray-500">{STAFF_ROLE_LABELS[actor.role]}</p>
            </div>
            <span
              aria-hidden
              className="flex size-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700"
            >
              {actor.name.slice(0, 1)}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
        <SidebarNav />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
