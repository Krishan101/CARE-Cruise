# CARE — Handoff: Phase 1 complete, Phase 2 next

**For:** teammates joining the build, and the agents that will build the feature slices S1–S14.
**State on 2026-12-06:** the design (Phase 0) and the foundation (Phase 1, F1–F6) are done and checked. No feature screens are built yet. Every API endpoint except login, logout and "me" returns `501 NOT_IMPLEMENTED`.

Read with: [CHECKLIST.md](CHECKLIST.md) (plan and progress) · [DESIGN.md](DESIGN.md) (screens, visual system, wireframes) · [STACK.md](STACK.md) (how it's built) · [SCHEMA.md](SCHEMA.md) (tables) · [PENDING.md](PENDING.md) (open questions). The business rules come from `CARE_Part2_Handoff.md` (course document, not in the repo): §4 roles, §7 rules R1–R10, §8 derived values.

---

## 1. Run it

```bash
npm install
cp server/.env.example server/.env     # DATA_SOURCE=mock, no database needed
npm run dev                            # client http://localhost:5173, API http://localhost:4000
```

| Check | Command | Result at handoff |
|---|---|---|
| Types | `npm run typecheck` | passes |
| Tests | `npm run test` | 339 pass (shared 97, server 242) |
| Lint | `npm run lint` | clean |
| Build | `npm run build -w @care/client` | passes; one bundle-size warning (planned fix: Q5) |

**Dev logins** (mock data only; the data resets on every server restart). Full scenario: [server/src/data/mock/SEED.md](../server/src/data/mock/SEED.md).

| Username | Password | Role | Lands on |
|---|---|---|---|
| `admin` | `care-admin-1` | Admin | `/trips` (until S5 lists trips) |
| `planner` | `care-planner-1` | Trips & bookings | `/trips` |
| `desk` | `care-desk-1` | Bookings only | `/trips` |
| `former` | `care-former-1` | Inactive staff | can't log in |
| `chidi.okafor@mail.com` | `care-guest-1` | Passenger | `/portal` |
| `priya.patel@mail.com` | `19840903` | Passenger, must change password | `/change-password` (S1 builds it) |

**Look at the design first:** sign in as `admin` and open **`/dev/ui`** (every UI component with the Patel family sample data) and **`/dev/ui/workspace`** (the group page frame, filled). These routes exist only in dev builds.

## 2. What's built

| Task | What it gives you | Where |
|---|---|---|
| F1 | npm workspaces (`@care/shared`, `@care/server`, `@care/client`), one lockfile, root scripts | `package.json`, `tsconfig.base.json` |
| F2 | One type per `AK_` table (UPPER_SNAKE columns, `'T'/'F'` flags), enum const arrays in CHECK order, email/phone patterns, varchar max lengths | `shared/src/schema/` |
| F3 | Every rule and derived value as a pure, tested function: age, trip summary and segment checks, R1–R4, R6–R8, entertainment min age, group statement (in cents), formatting, rule messages | `shared/src/rules/` |
| F4 | The API contract: 67 endpoints with roles, Zod request/response schemas (camelCase JSON), the error shape and HTTP status per code | `shared/src/api/` (`endpoints.ts` is the index) |
| F5 | Express core: sessions, role and forced-reset gates, validation, error mapping, a registry that mounts every endpoint; in-memory store with transactions; rule-checked seed; real login/logout/me | `server/src/core/`, `server/src/data/`, `server/src/modules/auth/` |
| F6 | Both themes (CARE Staff, CARE Portal), router with role guards for every route, staff layout (sidebar, trip switcher, Ctrl+K), portal layout, UI kit, group page shell, API client + TanStack Query, minimal login | `client/src/app/`, `client/src/ui/`, `client/src/lib/` |

**Verified at handoff:** all gates above were re-run by the orchestrator and pass; the code has no debug leftovers, bypasses, inline styles or raw colours in components. The F6 agent checked every route in headless Edge as each role (expected page, redirect or 403; no console errors), ran Astryx doctor on the build (25/25) and the hallmark static lint (0 FAIL). A second, independent browser pass by the orchestrator was skipped, so re-check routing by hand once S1/S5 land.

## 3. How to build a slice

Each slice owns `server/src/modules/<m>/**` and `client/src/features/<f>/**` (exact paths in the CHECKLIST slice table). Everything under `shared/**`, `server/src/core/**`, `server/src/data/mock/**`, `client/src/app/**` and `client/src/ui/**` is **frozen**: if you need a change there, stop and describe the exact change; the orchestrator applies it.

### Server: replace your module's stub `routes.ts`

```ts
// server/src/modules/groups/routes.ts
import type { Handlers } from '../../core/handler.ts'
import { notFound, ruleViolation } from '../../core/errors.ts'
import { findOtherGroupOnTrip, ruleMessage, RULES } from '@care/shared/rules'

export const handlers: Handlers = {
  'groups.get': async ({ params, data }) => {          // params already validated + typed
    const group = data.db.store.tables.AK_GUEST_GROUP.find((g) => g.GROUP_ID === params.groupId)
    if (!group) throw notFound('Group not found')
    const statementInput = await data.repos.statements.inputFor(group.GROUP_ID)
    return { /* shape typed from the endpoint's response schema */ }
  },
  'groups.addMember': async ({ params, body, data }) =>
    data.db.transaction(() => {
      // check R1 with findOtherGroupOnTrip(...) → throw ruleViolation(RULES.R1_..., ruleMessage(...), 'passengerId')
    }),
}
```

- **Endpoint ids, paths and roles come from `shared/src/api/endpoints.ts`.** Role checks, the forced-reset gate and Zod validation already run before your handler. Don't re-check roles.
- **Use the shared rule functions.** Never re-implement a rule: the client uses the same functions to disable options up front.
- **Errors:** throw the helpers in `core/errors.ts` (`ruleViolation`, `notFound`, `conflict(existingId)`, `structureLocked`, …). They map to the STACK.md error shape.
- **Writes that touch several tables** go inside `data.db.transaction(...)`. Read `store.tables.X` fresh on each call: a rollback replaces the tables object.
- **Mock-only for now.** Put a small repository in your module (see `server/src/data/trips.ts` for the pattern) so Q4 can add MySQL later without touching handlers.
- **Tests:** `createApp({ db: createMockDb() })` gives each test its own store. Write one passing and one violating case per rule you enforce.

### Client: build in `client/src/features/<f>/`

- **Start from the page stub** your feature already has (it renders a header and an empty state). Use `Page`, `PageHeader`, `DataTable`, `SidePanel`, `FormField`, `RuleNotice`, `Money`, `DateTime`, `CabinTag`, `StatusTag`, `BalanceTag` and `EmptyState` from `client/src/ui`. See them all on `/dev/ui`.
- **Data:** `client/src/lib/api.ts` (fetch wrapper → typed `ApiError`) with TanStack Query. After any group mutation, invalidate the group workspace query so the balance in the header stays live.
- **Group page sections** render from `client/src/features/groups/<section>/index.tsx` and receive the section props defined in `client/src/app/workspace.ts`.
- **Hard rules:** disable the action and show the reason underneath (`RuleNotice kind="hard"`). **Soft rules:** warning line, action still enabled. **Page-level states:** `RuleNotice kind="page"`.
- **Astryx rules** in `client/AGENTS.md` are binding: no raw `div`, no inline style, tokens only. Run the CLI from `client/` as `npm run astryx -- <cmd>`.
- **Design rules** in DESIGN.md §System are binding: sentence case, no "·"-joined meta, no gradients/emoji/card-in-card, copy plain with no exclamation marks.

### Every slice is done when

`npm run typecheck`, `npm run test` and `npm run lint` pass at the root; the slice's acceptance line in CHECKLIST.md holds; the screen passes the hallmark and unslop checks; and the final report lists files touched and any requested contract changes. Only the orchestrator ticks CHECKLIST boxes.

## 4. Open decisions

| # | What | Waiting on | Affects |
|---|---|---|---|
| **B1** | Where to store a check-in and the fee actually charged. Ask: `CHECKED_IN_AT` + `FEE_CHARGED_USD` on `AK_ENT_RESERVATION_GUEST`. Until then the fee is `FEE_USD × guests`, with no check-in step. | DB teammate | S11 check-in, S12 statement |
| **B2** | Delete / cancel / soft-delete policy. Until then nothing saved can be removed. | DB teammate | All removal UI |
| **B3** | MySQL connection details and a deployed database. | DB teammate | Q4 only |
| **B4** | Passenger email and phone are required and unique even for small children. | DB teammate | S7, Add member |
| A1–A5 | Working assumptions: default ship layout, invented seed data, passengers can edit contact details, entertainment min age enforced, default passenger password `YYYYMMDD`. | User / teammate | See PENDING.md |
| Design | The empty-value dash "—" conflicts with a hallmark copy rule; kept per DESIGN.md for now. | User | All tables |

## 5. Known gaps (not bugs)

- **Most pages are placeholders.** Staff land on `/trips` because the trip list arrives with S5.
- **The client bundle is one large chunk.** Route-level splitting is Q5.
- **Hallmark's rendered check needs puppeteer**, which isn't installed. The static check passes and the screens were checked in headless Edge instead.
- **Both themes are runtime themes** in `client/src/ui/theme/` rather than CLI-installed theme packages. They behave the same way.
- **Dev passwords are in a public repo.** They work only against local mock data.

## 6. Next steps

1. **Phase 2:** launch the 14 slices S1–S14 in parallel, one agent each, with the agent rules from CHECKLIST.md. S11 builds reservations with the B1 fallback; its check-in part waits on B1.
2. **Phase 3:** Q1 end-to-end flows, Q2 role matrix test, Q3 design pass on every screen; then Q4 (MySQL, after B3) and Q5 (bundle split).
3. **Keep chasing B1–B4** with the DB teammate. B1 and B4 change S11/S12 and S7 respectively.
