# CARE — Tech Stack (final)

Source of truth for scope and business rules: `CARE_Part2_Handoff.md`. This file fixes *how* we build it.

## Repo layout — npm workspaces monorepo

```
CARE-Cruise/
├── package.json        workspaces: shared, server, client
├── shared/             @care/shared — contracts both sides import
│   └── src/
│       ├── schema/     TS types, one file per AK_ table (mirrors the DDL exactly)
│       ├── rules/      pure functions for handoff §7 rules + §8 derived values
│       └── api/        Zod request/response schemas, one file per resource
├── server/             @care/server — Express 5 API (TypeScript)
│   └── src/
│       ├── core/       app, session, auth, RBAC, error format
│       ├── data/       repository interfaces + mock store + (later) MySQL impl
│       └── modules/<resource>/   routes.ts · service.ts · *.test.ts
├── client/             @care/client — React app
│   └── src/
│       ├── app/        router, layouts, providers, guards
│       ├── ui/         shared CARE components built on Astryx
│       └── features/<feature>/   pages + components for one feature
└── docs/               STACK.md, DESIGN.md, CHECKLIST.md
```

## Client
| Concern | Choice |
|---|---|
| Framework | React 19 + TypeScript, Vite 8 |
| Routing | React Router 7 |
| Components | **Astryx** (`@astryxdesign/core`, neutral theme) — staff console |
| Styling | Tailwind v4 for layout + passenger portal brand; Astryx tokens via `tailwind-theme.css` (`bg-surface`, `text-primary`, …) |
| Server state | TanStack Query (cache, refetch after mutations — keeps the group balance live) |
| Forms / validation | Zod schemas from `@care/shared/api`; same schema validates on server |
| Viewport | Desktop only |

## Server
| Concern | Choice |
|---|---|
| Runtime | Node 24, Express 5, TypeScript run via `tsx` |
| Auth | `express-session` cookie sessions; `bcryptjs` hashes; forced reset via `MUST_CHANGE_PASSWORD` |
| Authorization | `requireRole(...)` middleware keyed on `ACCOUNT_TYPE` + `PERMISSION_LEVEL` — every route, server-side |
| Validation | Zod (shared schemas) on every request body/query |
| Data | Repository interface per aggregate. `DATA_SOURCE=mock` → in-memory store seeded with FK-consistent fixtures. `DATA_SOURCE=mysql` → `mysql2` parameterized queries (wired once the teammate's DB is live) |
| Rules | §7 rules enforced in services by calling `@care/shared/rules` — the same functions the UI uses to disable options up front |

## API conventions
- REST JSON under `/api`. Plural resource paths: `/api/trips/:tripId/segments`.
- Error shape (UI maps `rule` to inline messages):
  ```json
  { "error": { "code": "RULE_VIOLATION", "rule": "R2_CABIN_CAPACITY", "message": "Cabin 742 has 2/2 beds used.", "field": "passengerId" } }
  ```
  Codes: `VALIDATION`, `RULE_VIOLATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `STRUCTURE_LOCKED`.
- Rule IDs `R1`–`R10` match handoff §7 numbering.
- Derived values (§8) are returned by read endpoints, never stored.

## Quality gates (every task)
- `npm run typecheck` and `npm run test` pass at root.
- Vitest for `shared` and `server` (supertest for routes).
- UI tasks: `/hallmark audit` + `/unslop` pass on the screen; no AI-slop tropes (see DESIGN.md).

## Design skills in use
hallmark (audit/anti-slop), unslop (cleanup passes), astryx (component docs via `npm run astryx -- docs …`). 21st Magic: not used.

## Open (blocked on teammate)
Column list is settled — see `SCHEMA.md` (from the Part 1 report). Remaining blockers B1–B3 are tracked in `CHECKLIST.md`.
