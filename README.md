# ClinicFlow — Multi-tenant Clinic Management SaaS (Thailand)

ClinicFlow is a multi-tenant clinic management SaaS for the Thai market: patient
registration (HN + เลขบัตรประชาชน), appointments, EMR encounters with ICD-10
diagnoses and prescriptions, THB billing with **VAT 7%**, inventory, and
dashboard analytics — with PDPA-aware consent tracking and a full audit trail.

> **Language note:** The product UI is in Thai (labels in `lib/labels.ts`), while
> the codebase, comments, and this documentation are in English.

## Features

| Module | Highlights |
| --- | --- |
| **Patients** | HN auto-numbering (`HN-#####`), Thai national ID validation (13 digits, masked everywhere), PDPA marketing-consent capture per channel, search + archive/restore |
| **Appointments** | Per-provider overlap detection, statuses (WAITING / IN_ROOM / COMPLETED / CANCELLED / NO_SHOW), day & status filters, link-to-encounter on chart |
| **EMR encounters** | Chief complaint, vitals, ICD-10 diagnosis codes (uppercased), prescription list with dosage/frequency/duration, follow-up date; completing marks the linked appointment COMPLETED |
| **Billing** | Tax invoices `INV-YYYYMM-###` per clinic, line items, discount before VAT, **server-side VAT 7% totals**, payment (PromptPay QR / cash / card / transfer) and void actions, overdue tracking |
| **Inventory** | Categories (ยา/เวชภัณฑ์/วัสดุ/อื่นๆ), lot + expiry, low-stock thresholds, **absolute** stock adjustments with reason, expiring-within-90-days warnings |
| **Dashboard** | Revenue by day, appointment mix, top diagnoses, low stock; per-page KPIs (outstanding balance, today's queue, Rx count) |
| **Settings** | Tenant profile, staff roster, latest audit entries |

Every mutation writes an audit entry (actor, action, timestamp) viewable under
**Settings → บันทึกการตรวจสอบ**.

## Demo mode vs Clerk mode

The app has **one build-time switch** for authentication (see `lib/clerk.ts`):

- **Demo mode (default, zero setup)** — build/run **without** Clerk keys. All
  requests use a seeded demo session: clinic `sukhumvit`
  (คลินิกสุขภาพสุขุมวิท) with actor `พญ.อริสา เชนวานิช` (ADMIN). Data is
  in-memory and reseeds on every boot — perfect for local exploration, CI, and
  screenshots.
- **Clerk mode (production)** — set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` +
  `CLERK_SECRET_KEY` **in the environment used for `next build`** (the public
  key is inlined at build time). Requests then resolve the clinic from the
  signed-in user's Clerk Organization.

Check which mode a running build is in: `GET /api/health` → `authMode:
"demo" | "clerk"`.

## Getting started

Requirements: **Node 22+** and **pnpm 10.33.4** (`corepack enable` picks it up
from `package.json` → `packageManager`).

```bash
pnpm install          # install dependencies
pnpm dev              # demo mode dev server → http://localhost:3000
```

Sign in (if you add Clerk keys): the app redirects to `/sign-in` and back to
`/dashboard`.

### Enable Clerk (production auth)

1. Create an application at [dashboard.clerk.com](https://dashboard.clerk.com).
2. Enable **Organizations** in Clerk (clinic = organization = tenant).
3. Copy keys into `.env.local` (see `.env.example`):
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
4. Restart `pnpm dev` (or rebuild) — the app now runs in Clerk mode.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server (Turbopack) — demo mode unless Clerk keys are set |
| `pnpm build` | Production build (`next build`) |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint 9 flat config (`eslint-config-next`) |
| `pnpm type-check` | `tsc --noEmit` |

## Tech stack

- **Next.js 16** (App Router, Turbopack, async `params`/`searchParams`) +
  **React 19** + **TypeScript 5.9**
- **Tailwind CSS 4** (PostCSS plugin, no config file — tokens in CSS)
- **Clerk 7** for auth + organizations (optional; demo mode otherwise)
- **Zero external services**: the domain layer is an in-memory, per-boot
  seeded store (`lib/domain/store.ts`) with a typed interface designed to swap
  to **PostgreSQL + Prisma** later — see `docs/ARCHITECTURE.md` for the
  migration path and the original specs in `docs/specs/`.

## Project layout

```
app/
  api/            REST API routes (patients, appointments, encounters,
                  invoices (+pay/void), inventory, stats, health)
  dashboard/      Thai-UI pages: overview, patients (+[id]), appointments,
                  encounters, billing (+[id] tax invoice), inventory, settings
  components/     UI kit, forms, action controls, client panel wrappers
lib/
  domain/         types, errors, in-memory store (all business rules)
  api.ts          JSON envelope helpers + withApi() rate limiting
  session.ts      demo/Clerk session resolution
  clerk.ts        build-time Clerk availability flag
  validate.ts     request body validation helpers (throw BadRequest)
  format.ts       THB/VAT/date/age/Thai-ID-mask formatters (client-safe)
  labels.ts       Thai labels for statuses, types, categories
docs/
  ARCHITECTURE.md tenancy, billing, PDPA, time conventions, migration path
  specs/          original uploaded spec documents (read-only reference)
  workflows/      CI workflow (ci.yml) — copy to .github/workflows/ to activate
```

## API conventions

All API routes under `/api/*` (except `/api/health`) require a session and
return a uniform envelope:

```jsonc
// success
{ "ok": true, "data": { /* ... */ } }
// failure
{ "ok": false, "error": { "message": "…", "status": 422 } }
```

Domain errors map to HTTP statuses: `NotFound` → 404, `Conflict` → 409
(overlap, pay-when-paid, …), `BadRequest` → 400 (validation),
`DomainError` → 422, anything else → 500. Rate limits per actor: reads
300/min, writes 60/min (`lib/rate-limit.ts`).

## CI

CI runs on push/PR to `main` (and `genspark_ai_developer`): install with a
frozen lockfile → type-check → lint → keyless demo-mode build (Node 22,
pnpm 10.33.4).

The workflow file lives at [`docs/workflows/ci.yml`](docs/workflows/ci.yml)
because the automation token that publishes this branch (a GitHub App
installation token) lacks the `workflows` permission required to create
`.github/workflows/*`. Activating CI is a one-step move for a repo owner:

```bash
mkdir -p .github/workflows && cp docs/workflows/ci.yml .github/workflows/ci.yml
git add .github/workflows/ci.yml
git commit -m "ci: activate GitHub Actions workflow"
git push
```

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — tenancy model, session
  resolution, UTC convention, billing math, PDPA handling, Prisma migration path
- [`docs/specs/`](docs/specs/) — the two uploaded specification documents this
  implementation was derived from (CI/CD pipeline spec + tech stack/architecture
  spec, kept verbatim as reference)
