# ClinicFlow Architecture

This document explains how ClinicFlow is put together: the tenancy model,
session resolution, time conventions, billing math, PDPA handling, API layer,
and the migration path from the in-memory store to PostgreSQL + Prisma.

The original specification documents live in
[`docs/specs/`](./specs/) — [`ci-cd-pipeline.md`](./specs/ci-cd-pipeline.md)
(CI/CD, Docker, Helm) and [`tech-stack.md`](./specs/tech-stack.md)
(Prisma schemas, multi-tenancy, PDPA, 3-phase scaling). Where this
implementation narrows the spec for a single deployable Next.js app, that is
called out below.

## 1. Stack & shape

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router (server components by default, Turbopack dev) |
| UI | React 19, Tailwind CSS 4 (tokens in `app/globals.css`, no JS config) |
| Language | TypeScript 5.9 strict |
| Auth | Clerk 7 (organizations) — **optional**, demo mode otherwise |
| Domain | In-memory seeded store (`lib/domain/store.ts`) behind a typed interface |
| Hosting target | Single Next.js app (server components + route handlers) |

The spec's target architecture is a NestJS monorepo (`apps/api`, `apps/web`,
mobile) on PostgreSQL/Redis/Elasticsearch/K8s (see `docs/specs/tech-stack.md`).
This repo implements the **same domain model and business rules** as one
Next.js app so the whole SaaS is reviewable and runnable with zero external
services; §8 describes the intended extraction path.

## 2. Multi-tenancy

**A clinic is a tenant.** Every domain record carries `clinicId`, and *every*
store query takes `clinicId` as its first argument — there is no code path that
lists records across tenants.

```
Patient      ─┐
Appointment  ─┤
Encounter    ─┼─ all scoped by clinicId
Invoice      ─┤
InventoryItem─┤
AuditEntry   ─┘
```

In Clerk mode the tenant is resolved from the signed-in user's **active Clerk
Organization** (1:1 with `clinic.clerkOrgId`, provisioned via organization
webhook in production). This maps to the spec's "tenant per organization"
model; the spec's heavier *schema-per-tenant* isolation is a Phase-2/3
deployment decision that does not change application code because scoping is
already centralized in the store (see §8).

## 3. Sessions: demo mode vs Clerk mode

`lib/clerk.ts` defines a single **build-time** flag:

```ts
CLERK_CLIENT_ENABLED = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
```

`NEXT_PUBLIC_*` variables are inlined during `next build`, so whether the app
runs with real auth is decided **at build time**, not request time.

`lib/session.ts#getSession()` then resolves a `Session { clinic, actor, demo }`:

- **Clerk mode** — `auth()` + `currentUser()` from `@clerk/nextjs/server`
  (dynamically imported so builds without keys don't bundle it); clinic from
  `orgId` → `store.getClinicByClerkOrgId()`, falling back to the demo tenant
  when the org isn't provisioned yet.
- **Demo mode** — seeded session: clinic `sukhumvit`
  (คลินิกสุขภาพสุขุมวิท), actor `พญ.อริสา เชนวานิช` (ADMIN,
  `user_demo`). Every mutation still flows through the same audit trail.

`GET /api/health` reports `authMode: "demo" | "clerk"` so a running build can
be probed without guessing.

## 4. Time convention: everything is UTC ISO-8601

All dates — birth dates, appointment times, invoice timestamps, audit entries
— are stored and passed around as **ISO-8601 strings** (`YYYY-MM-DD` or full
ISO timestamps). This keeps them serializable across the server/client
boundary (props to client components, JSON API responses) with no hydration
mismatch.

`lib/format.ts` renders them deterministically: `formatDate` /
`formatDateTime` / `formatTime` use **UTC** with `en-GB` ordering
(03/09/2026), so server and client always agree. UIs that show clock times
label them with a `UTC` marker, and the clinic's display timezone
(`clinic.timezone`, e.g. `Asia/Bangkok`) is shown as reference metadata on
Settings. The `Asia/Bangkok` wall-clock conversion is a follow-up alongside
the Prisma migration.

Two purity rules follow from this:

1. Server pages that need "now" (filters, expiry windows) compute it once
   into a const **before** JSX (e.g. `const nowMs = new Date().getTime()`),
   never during render — `react-hooks/purity` enforces this.
2. Anything date-derived that must be stable between server render and client
   hydration is formatted on the server.

## 5. Billing: THB with VAT 7%, computed on the server

`THAI_VAT_RATE = 0.07` (`lib/format.ts`) is the single source of the rate.
`computeTotals` in `lib/domain/store.ts` is the **only** place totals are
authoritative:

```
subtotal = round2(Σ quantity × unitPrice)
taxable  = max(0, subtotal − discount)      // discount applies BEFORE VAT
vat      = round2(taxable × 0.07)
total    = round2(taxable + vat)
```

with `round2(n) = Math.round(n × 100) / 100`. Validation: items need
description + quantity > 0 + unitPrice ≥ 0; discount ∈ [0, subtotal].

The invoice form (`app/components/invoice-form.tsx`) mirrors this math in
`previewTotals()` for a live preview — deliberately duplicated so the client
never has to trust its own arithmetic for the persisted record (the server
recomputes on POST).

Numbering: `INV-YYYYMM-###` from a per-clinic counter (`INV-202609-001`).
Default due date is 14 days after issue (`dueInDays`, selectable 0/7/14/30).
Payments record a `PaymentMethod` (PromptPay QR default) + `paidAt`; paying a
PAID/VOID invoice or voiding a PAID invoice raises `ConflictError` → HTTP 409.

## 6. PDPA (Thai Personal Data Protection Act)

Three concrete mechanisms, all in app code:

1. **Consent capture** — `Patient.pdpaConsent { marketing, consentedAt,
   channel }` (channel ∈ WEB/PAPER/KIOSK/MOBILE). Toggling marketing consent
   resets `consentedAt` and defaults the channel to WEB. Patient detail page
   shows the full consent record.
2. **Minimisation in UI** — the 13-digit Thai national ID is **masked**
   (`maskThaiId`, `lib/format.ts`) in every list view; the full ID appears
   only on the patient chart. Consent status is visible on registration forms.
3. **Audit trail** — every store mutation funnels through `recordAudit(...)`
   storing actor, action, resource, summary, timestamp, scoped by `clinicId`.
   The latest 30 entries render on Settings → บันทึกการตรวจสอบ
   (`listAudit` returns newest-first).

The spec's dedicated consent-management service (§PDPA in
`docs/specs/tech-stack.md`) is a Phase-2 extraction; the data model above is
already shaped for it.

## 7. API layer

Route handlers under `app/api/**` follow one canonical pattern
(`lib/api.ts`):

```ts
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;              // Next 16: params is a Promise
  const session = await getSession();
  return withApi("write", async () => {
    const body = expectObject(await readJson(request));
    const quantity = requiredNumber(body, "quantity");
    return jsonOk(store.adjustInventory(session.clinic.id, id, { quantity, reason }, session.actor));
  }, session);
}
```

- **Envelope**: `{ ok: true, data }` or `{ ok: false, error: { message, status } }`.
- **Error mapping** (`toErrorResponse`): `NotFoundError` → 404,
  `ConflictError` → 409, `BadRequestError` → 400, `DomainError` → 422,
  anything else → 500.
- **Validation** (`lib/validate.ts`): `requiredString` / `optionalString` /
  `requiredNumber` / `optionalNumber` / `optionalBoolean` /
  `requiredEnum` / `optionalEnum` / array helpers — all throw
  `BadRequestError` (→ 400). PATCH endpoints use `"key" in body` presence
  guards so omitted fields are left untouched (`updatePatient` only applies
  fields `!== undefined`).
- **Rate limiting** (`withApi` → `lib/rate-limit.ts`): fixed-window in-memory
  limiter keyed `${kind}:${actor.id}` — reads 300/min, writes 60/min. 429 +
  `Retry-After` on breach. The spec's Redis-backed limiter is the
  multi-instance upgrade; the interface (`checkRateLimit(key, kind)`) stays.
- **`/api/health`** is deliberately unauthenticated/unlimited: a liveness
  probe reporting `status/service/time/authMode`.

One semantic worth calling out: **`adjustInventory` sets the ABSOLUTE
quantity** (`item.quantity = input.quantity`), not a delta — the UI hints
"ป้อนยอดรวมใหม่ ไม่ใช่จำนวนที่เพิ่ม/ลด" accordingly.

## 8. Domain store → PostgreSQL + Prisma migration path

`lib/domain/store.ts` is an in-memory implementation of a deliberately
narrow interface, seeded on boot (persisted on `globalThis` so Next dev
HMR doesn't wipe it). `lib/domain/types.ts` mirrors the spec's Prisma models
(same fields, same enums: `AppointmentStatus`, `InvoiceStatus`, …), so the
swap is mechanical:

1. **Schema first** — author `prisma/schema.prisma` from
   `docs/specs/tech-stack.md` §Prisma (models already match types 1:1).
2. **Implement `PrismaClinicStore`** with the same method signatures
   (`listPatients(clinicId, …)`, `createInvoice(clinicId, …)`, …). Every
   query keeps the `clinicId` predicate — that's the whole tenant firewall,
   and it must survive the migration.
3. **Swap the export** at the bottom of `store.ts`
   (`new ClinicStore(...)` → `new PrismaClinicStore(prisma)`); callers
   (pages, API routes, `getSession`) are unchanged.
4. **Preserve invariants in the DB layer too** — unique indexes
   (`clinicId + hn`, `clinicId + number`), overlap checks for appointments,
   status-transition guards for invoices. Don't rely on the app alone.
5. **Extract the API layer** into the spec's NestJS service when the
   monorepo split happens; the route handlers are already thin
   (session → validate → store → envelope).

Schema-per-tenant (spec Phase 2/3) then becomes a connection-routing concern
inside `PrismaClinicStore`, invisible to the rest of the codebase.

## 9. Rendering model (Next.js 16 specifics)

- Pages are **server components**; interactivity lives in small `"use client"`
  components (forms, action controls) under `app/components/`.
- `Disclosure` uses a render-prop (`children: (api) => ReactNode`), which
  cannot cross the server→client boundary — hence thin client wrappers
  (`new-patient-panel.tsx`, `new-appointment-panel.tsx`,
  `new-encounter-panel.tsx`, `new-invoice-panel.tsx`) that own the client
  boundary and pass plain props.
- Dynamic pages `await` their `params` / `searchParams` (Promises in
  Next 16): `async function Page({ params }: { params: Promise<{ id: string }> })`.
- Pages reading live store data export `dynamic = "force-dynamic"` so nothing
  is statically cached against the in-memory seed.

## 10. CI

The CI workflow is adapted from the spec's monorepo pipeline
(`docs/specs/ci-cd-pipeline.md` §1.1) to this single app: Node 22 +
pnpm 10.33.4, `pnpm install --frozen-lockfile` → `pnpm type-check` →
`pnpm lint` → `pnpm build`. The build intentionally runs **without** Clerk
keys (demo mode), which is also what makes it hermetic in CI. The spec's
Docker/Helm/mobile/database-migration pipelines apply when the monorepo split
lands (§8).

The workflow is kept at `docs/workflows/ci.yml` rather than
`.github/workflows/ci.yml` because the GitHub App token that publishes this
branch cannot write `.github/workflows/*` (no `workflows` permission).
Activating CI is a one-step move for a repo owner:

```bash
mkdir -p .github/workflows && cp docs/workflows/ci.yml .github/workflows/ci.yml
```
