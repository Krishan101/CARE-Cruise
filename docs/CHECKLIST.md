# CARE — Build Checklist

Read first: `STACK.md` (how) · `SCHEMA.md` (data) · `DESIGN.md` (look, written in Phase 0) · `CARE_Part2_Handoff.md` (what/rules).

## How this checklist runs

- **Phases are sequential; tasks inside a phase marked ∥ run in parallel** (one agent per task).
- **Every task owns an explicit set of paths.** An agent writes *only* inside its owned paths. Everything else is read-only to it.
- **Contracts are frozen once Phase 1 ends**: `shared/**`, `server/src/core/**`, `server/src/data/mock/**`, `client/src/app/**`, `client/src/ui/**`. If a slice needs a contract change, it stops and reports the exact change needed — the orchestrator applies it, then resumes the slice.
- **Only the orchestrator ticks boxes in this file** (avoids merge conflicts).
- **Done =** owned code written · `npm run typecheck` + `npm run test` green at root · acceptance checks below pass · for UI: `/hallmark audit` and `/unslop` findings resolved or justified · final report lists files touched + any contract requests.

### Agent rules (paste into every agent prompt)
1. Stay inside your owned paths. Never edit `docs/`, SQL files, or another task's paths.
2. Use types from `@care/shared/schema`, schemas from `@care/shared/api`, and rule functions from `@care/shared/rules` — never re-implement a rule.
3. Enforce every rule server-side; mirror it in the UI by disabling the action with the inline reason (hard rules) or a warning (soft rules).
4. Every route uses `requireRole(...)` per the permission matrix (handoff §4).
5. Staff screens use Astryx components + `client/src/ui` wrappers; follow DESIGN.md. No gradients, glass, emoji icons, card-grid dashboards, or chatty copy.
6. No delete/cancel flows (blocked — B2).
7. Write tests for your service rules (Vitest) — one passing and one violating case per rule.

---

## Blockers (owner: DB teammate / user)
Full log of open items and working assumptions: `PENDING.md` — check it every session.
- [ ] **B1 — Check-in fee storage.** The schema has no checked-in flag or charged-fee column on `AK_ENT_RESERVATION`/`_GUEST`. Options: (a) teammate adds e.g. `CHECKED_IN_AT` + `FEE_CHARGED_USD` on `AK_ENT_RESERVATION_GUEST`; (b) treat fee as `FEE_USD × guest rows` with no check-in step and no override. *Blocks S11 check-in + S12 entertainment line in statement.*
- [ ] **B2 — Delete / cancel / soft-delete policy.** *Blocks all removal UI.*
- [ ] **B3 — MySQL connection + seeded DB.** *Blocks Q4 only; everything else runs on mock.*
- [ ] **B4 — Passenger EMAIL/PHONE required + unique for children.** Make them nullable for minors, or confirm as designed. *Affects S7 create form + W1 Add member.*

---

## Phase 0 — Design direction (orchestrator + user, sequential)
- [x] **D1 Screen inventory & sitemap** → `docs/DESIGN.md` §Screens: every route, owning role(s), purpose, primary table/action. Reviewed with user.
- [x] **D2 Visual system** → `docs/DESIGN.md` §System: type scale, spacing, neutral palette + single accent, status colours, density, table/form/side-panel patterns, copy tone. Built on Astryx neutral tokens. Passenger portal brand defined separately. Checked against hallmark/unslop principles.
- [x] **D3 Key-screen wireframes** → `docs/DESIGN.md` §Wireframes: group workspace, itinerary editor, cabin table + bulk add, trip pricing auto-suggest, passenger portal home. User sign-off required before Phase 2.

## Phase 1 — Foundation (contracts + stubs)

Order: F1 → F2 → (F3 ∥ F4) → (F5 ∥ F6)

- [x] **F1 Monorepo & tooling** — owns: root `package.json`, `tsconfig.base.json`, `shared/package.json`, `server/package.json`, `server/tsconfig.json`, root scripts.
  npm workspaces (`shared`, `server`, `client`); server → TypeScript + `tsx`; Vitest in shared + server; root `dev` (client+server), `typecheck`, `test`, `lint`.
  ✔ `npm run dev` serves client and `/api/health`; `npm run typecheck` green.
- [x] **F2 Schema types** — owns: `shared/src/schema/**`.
  One TS type per AK_ table, exact column names (UPPER_SNAKE), enums as string-literal unions, `T|F` flags typed as `'T'|'F'`. Mirrors `SCHEMA.md` 1:1.
  ✔ 23 tables covered; enum unions match CHECK constraints.
- [x] **F3 Rules & derived values** ∥ — owns: `shared/src/rules/**`.
  Pure functions + Vitest:
  `ageOn(dob, date)` · `tripSummary(segments)` → start/end port, start/end datetime, nights · `tripsOverlap(a, b)` (R3) · `cabinCapacityCheck(type, occupants, tripStart)` (R2) · `packageEligibility(pkg, dob, tripStart)` (R6) · `entertainmentEligibility(ent, dob, date)` · `locationPriceOrderOk(prices)` + `suggestLocationPrices(base)` (R8) · `groupStatement(...)` (§8 formula, line items + balance) · `defaultPassengerPassword(dob)` · `ruleMessage(ruleId, ctx)`.
  ✔ ≥1 pass + ≥1 violate test per rule; statement test reproduces handoff §8 formula by hand.
- [x] **F4 API contract** ∥ — owns: `shared/src/api/**`.
  Zod request/response schemas + an endpoint table (`method`, `path`, `roles`, `request`, `response`) for every resource used by S1–S14. Shared error schema (`STACK.md`). Response read-models include derived fields (age, trip summary, balance).
  ✔ Every S-task endpoint present; roles column matches handoff §4 matrix.
- [x] **F5 Server core + mock data** ∥ — owns: `server/src/core/**`, `server/src/data/mock/**`, `server/src/index.ts`, `server/src/modules/*/routes.ts` (stubs only).
  Express app, session, `requireAuth`, `requireRole`, forced-password-change gate, Zod validate middleware, error mapper → `STACK.md` error shape. In-memory tables for all 23 AK_ tables + FK-consistent seed (≥2 ships, one with trips (locked) and one without; 3 trips incl. back-to-back on one ship; groups with kids <5, teens, 21+; seeded admin + one user per staff level + passenger accounts). Every S-module route registered and returning `501`.
  ✔ All F4 endpoints respond (`501` or real); role gate returns `403` for wrong role in a table-driven test.
- [x] **F6 Client shell + UI kit** ∥ — owns: `client/src/app/**`, `client/src/ui/**`, `client/src/lib/**`, `client/src/features/*/index.tsx` (stubs only).
  Router with role-guarded routes for every screen in DESIGN.md (placeholder pages); staff layout (sidebar, trip switcher, Ctrl+K shell), portal layout (separate brand); API client + TanStack Query setup + error→inline-message mapping; UI wrappers: `DataTable`, `SidePanel`, `FormField`, `Money`, `DateTime`, `RuleNotice` (hard/soft), `StatusTag`, `EmptyState`, `PageHeader`. **Group workspace shell** with section slots (Members, Cabins, Occupancy, Packages, Entertainment, Payments, Statement) each rendering `features/groups/<section>/index.tsx`.
  ✔ Every route reachable per role; hidden for others; hallmark audit clean on shell.

## Phase 2 — Feature slices (all ∥ after Phase 1)

Each slice owns `server/src/modules/<m>/**` (except it *replaces* the stub `routes.ts`) and `client/src/features/<f>/**`.

| ID | Slice | Server owns | Client owns | Rules | Roles |
|---|---|---|---|---|---|
| S1 | Login page polish, forced reset, change password (login/logout/me API already built in F5) | `modules/auth` | `features/auth` | R10 | all |
| S2 | Staff accounts (create, set level, activate/deactivate) | `modules/accounts` | `features/accounts` | R9, R10 | ADMIN |
| S3 | Catalogs: ports, stateroom types, entertainment, packages | `modules/catalogs` | `features/catalogs` | — | ADMIN |
| S4 | Ships + structure: cabins table w/ bulk add from default template, ent units, restaurants; lock banner | `modules/ships` | `features/fleet` | R5 | ADMIN |
| S5 | Trips + itinerary editor (ordered segments, derived preview, overlap guard) | `modules/trips` | `features/trips` | R3, R5 trigger | ADMIN, T&B |
| S6 | Trip pricing (offer cabins, auto-suggest by location, surcharge) | `modules/pricing` | `features/pricing` | R4, R8 | ADMIN, T&B |
| S7 | Passenger directory (search email/phone, create/edit) + provision passenger account | `modules/passengers` | `features/passengers` | dedupe, R10 | all staff |
| S8 | Group create + members + lead | `modules/groups` | `features/groups/members` | R1 | all staff |
| S9 | Cabin booking + occupancy assignment + trip manifest (`…/manifest`) | `modules/bookings` | `features/groups/cabins`, `features/groups/occupancy`, `features/manifest` | R2, R4, R7 | all staff |
| S10 | Package sales | `modules/package-sales` | `features/groups/packages` | R6 | all staff |
| S11 | Entertainment reservations (+ check-in once B1 resolved) | `modules/reservations` | `features/groups/entertainment` | ent MIN_AGE | all staff |
| S12 | Payments + group statement view | `modules/payments`, `modules/statements` | `features/groups/payments`, `features/groups/statement` | §8 | all staff |
| S13 | Passenger portal (trip, itinerary, cabin, packages=venue access + restaurants, reservations, payments, balance, password, contact edit) | `modules/portal` | `features/portal` | own-data only | PASSENGER |
| S14 | Global search for Ctrl+K (passengers, groups, trips, cabins) | `modules/search` | `features/search` | — | all staff |

**Per-slice acceptance (in addition to Done):**
- [x] S1 — inactive account can't log in; `MUST_CHANGE_PASSWORD='T'` blocks every route except change-password; hashes only.
- [x] S2 — non-admin gets 403; created account has `ACCOUNT_TYPE='STAFF'` + matching subtype row in one transaction.
- [x] S3 — CHECK domains/ranges validated before save with field-level messages.
- [x] S4 — locked ship: all structure mutations return `STRUCTURE_LOCKED`; UI shows read-only table + reason. Bulk add rejects duplicate cabin numbers per ship.
- [x] S5 — first segment no arrival, last no departure; overlapping trip on same ship blocked with the conflicting trip named; live start/end/nights preview.
- [ ] S6 — only the trip's ship's cabins listable; suggested prices ascend by location; manual edit breaking order (within the same stateroom type on the trip) is blocked inline.
- [x] S7 — search by exact email or phone finds existing record; create with duplicate email/phone is blocked with link to existing; account username = email, password from DOB, `MUST_CHANGE_PASSWORD='T'`.
- [ ] S8 — adding a passenger already in another group on the same trip is blocked, naming that group; exactly one lead.
- [ ] S9 — only priced, unbooked cabins of the trip offered; already-booked shows who has it; occupant must be a group member; 5+ count ≤ `NUM_BEDS` with "n/N beds" shown; under-5 shown as not using a bed.
- [ ] S10 — under-5 and under-`MIN_AGE` (at trip start) guests disabled with reason; price shown as PER_NIGHT × nights or PER_TRIP.
- [ ] S11 — group-level reservation, per-member include/exclude; under-age members disabled.
- [ ] S12 — statement line items equal `groupStatement()`; payments amount > 0, method enum; balance updates live after any workspace mutation.
- [ ] S13 — passenger sees only own trip/group data (403 on any other id); restaurants list with access derived from packages; email change updates username.
- [ ] S14 — results grouped by type; respects role (BOOKINGS_ONLY never sees admin entities).

*Ticked S2, S3, S4, S5 and S7 (2026-12-06): automated acceptance tests plus a headless-browser pass per role. The hallmark/unslop audit per screen is deferred to Q3 (the skills were not available to slice agents). Staff and portal themes moved to hallmark Refract and Loom the same day (DESIGN.md §System).*

## Phase 3 — Integration & polish
- [ ] **Q1 E2E flows** (Playwright) — handoff workflows A–D on mock data. Owns `e2e/**`.
- [ ] **Q2 RBAC matrix test** — every endpoint × 4 roles + anonymous vs handoff §4. Owns `server/test/rbac.test.ts`.
- [ ] **Q3 Design pass** — `/hallmark audit` + `/unslop` on every screen; fixes applied per screen owner path. Orchestrator coordinates.
- [ ] **Q4 MySQL data layer** (blocked B3) — implement each module's repo against `mysql2`; transactions for booking/occupancy; run suite with `DATA_SOURCE=mysql`.
- [ ] **Q5 Bundle split** — route-level code splitting; build warning gone.

## Parallelism map
```
D1 → D2 → D3 ─┐
F1 → F2 ──────┼→ F3 ∥ F4 → F5 ∥ F6 → S1 … S14 (14 agents ∥) → Q1 ∥ Q2 ∥ Q3 → Q4 → Q5
```
(F1–F4 can start while D2/D3 are in review; F6 waits for D3.)
