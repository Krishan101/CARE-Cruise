# CARE — Design

Read with: `STACK.md` (how) · `SCHEMA.md` (data) · `CARE_Part2_Handoff.md` (rules, roles §4).
Sections: **Screens** (D1) · **System** (D2, pending) · **Wireframes** (D3, pending).

---

## Screens (D1)

### Role keys
`A` = ADMIN · `TB` = TRIPS_AND_BOOKINGS · `B` = BOOKINGS_ONLY · `P` = PASSENGER. "Staff" = A, TB, B.
A role not listed for a route gets the 403 screen for a direct URL, and the route is left out of their nav, Ctrl+K and links.
`(ro)` = read-only for that role: same route, no edit controls.

### Routing principles
- **Trip-scoped URLs.** Everything that belongs to one trip lives under `/trips/:tripId/…`. The trip switcher swaps `:tripId` and keeps the rest of the path (`/trips/7/groups` → `/trips/9/groups`). On a page tied to one record, such as a group, it goes to the new trip's list page instead. Because the trip is in the URL, links can be shared and the back button works.
- **One login.** `/login` serves staff and passengers. After sign-in, `ACCOUNT_TYPE` sends the user to the staff console or to `/portal`.
- **Forced reset first.** While `MUST_CHANGE_PASSWORD='T'`, every route redirects to `/change-password`. The server enforces this too.
- **Side panels, not pages, for create/edit** of single rows (passenger, catalog item, payment, staff account). Full pages only for records with structure (ship, trip, group).
- **No delete/cancel UI** anywhere until B2 is settled.

### Public & account
| Route | Roles | Purpose | Primary content / action |
|---|---|---|---|
| `/login` | anon | Sign in | Username (email for passengers) + password. Inactive account → inline reason. |
| `/change-password` | all | Forced first-login reset; also a voluntary change | Current + new + confirm. Only screen reachable while reset is pending. |
| `/403`, `/404` | all | Not allowed / not found | Plain message + link back to the user's home. |

### Staff console — layout
```
┌ Sidebar ─────────────────┐┌ Page ──────────────────────────────────────┐
│ [Trip switcher ▾]        ││ PageHeader: title, key facts, actions       │
│  Mediterranean Spring 26 ││                                             │
│  Aurora                  ││ Table / workspace                           │
│  12–19 Apr 2026          ││                                    ┌──────┐ │
│                          ││                                    │ Side │ │
│ This trip                ││                                    │ panel│ │
│  Groups                  ││                                    │      │ │
│  Manifest                ││                                    └──────┘ │
│  Itinerary               ││                                             │
│  Cabin pricing   (A, TB) ││                                             │
│ Directory                ││                                             │
│  Passengers              ││                                             │
│  Trips                   ││                                             │
│ Admin            (A)     ││                                             │
│  Fleet                   ││                                             │
│  Catalogs                ││                                             │
│  Staff accounts          ││                                             │
│ ──────────────           ││                                             │
│ Jo Ortiz              ▾  ││   Ctrl+K anywhere opens the command bar     │
│ Bookings only            ││                                             │
└──────────────────────────┘└─────────────────────────────────────────────┘
```
- **Staff home (`/`)** redirects to `/trips/:tripId/groups` for the last-used trip. If there is none yet, it uses the next trip that starts on or after today; if there are no trips, `/trips`. There's no dashboard.
- **Trip switcher** lists trips by start date and puts upcoming and in-progress trips first. Each entry shows name, ship and dates, and you can type to filter.
- **Ctrl+K** (S14) searches passengers, groups, trips and cabins, plus navigation commands. Results are grouped by type and filtered by role.

### Staff console — this trip (`/trips/:tripId/…`)
| Route | Roles | Purpose | Primary content / action | Slice |
|---|---|---|---|---|
| `…/groups` | Staff | Booking desk for the trip | Table: group name, type, lead, members, cabins, balance. **New group** (panel: name, type, pick lead from directory). Row → workspace. | S8 |
| `…/groups/:groupId` | Staff | **Group workspace.** One page, all booking work for a group | Header: group, trip, lead, balance (live). Section nav, deep-linkable with `#members` etc.: **Members** · **Cabins** · **Occupancy** · **Packages** · **Entertainment** (incl. check-in, after B1) · **Payments** · **Statement**. | S8–S12 |
| `…/manifest` | Staff (ro) | Occupancy sheet for the whole trip | Table of every priced cabin: deck, number, type, location, booked by (group link), occupants (5+ count vs beds; under-5 marked). Filters: deck, booked/available, group. | S9 |
| `…/itinerary` | A, TB · B (ro) | Build or view the ordered port calls | Ordered segment table (seq, port, arrival, departure). Derived preview: start port, end port, start/end, nights. Overlap error names the conflicting trip. | S5 |
| `…/pricing` | A, TB | Offer and price the ship's cabins for this trip | Cabin table (deck, number, type, location, offered, price/night, extra pax/night, booked by). Base-price auto-suggest by location; order guard. | S6 |

### Staff console — directory
| Route | Roles | Purpose | Primary content / action | Slice |
|---|---|---|---|---|
| `/passengers` | Staff | Find or create a returning customer | Search box first (email or phone, exact match; name as a secondary filter). Table of results. **New passenger** panel blocks a duplicate email or phone and links to the existing record. | S7 |
| `/passengers/:passengerId` | Staff | One passenger | Profile (edit in panel), age, trips/groups history (links to workspaces), portal account status + **Create portal account** / activate / deactivate. | S7 |
| `/trips` | Staff · A, TB edit | All trips across ships | Table: trip, ship, start port → end port, dates, nights, groups, cabins booked/offered. **New trip** (A, TB): name + ship → goes to itinerary. | S5 |

### Staff console — admin (`A` only)
| Route | Purpose | Primary content / action | Slice |
|---|---|---|---|
| `/fleet` | Ships | Table: ship, cabins, venues, ent. units, trips, lock state. **New ship** (name + "start from default layout"). | S4 |
| `/fleet/:shipId` | Ship structure | Tabs: **Cabins** (spreadsheet-style table + bulk add) · **Entertainment units** · **Restaurants**. If the ship has a trip, every tab is read-only and a lock banner names the trip that locked it. | S4 |
| `/catalogs/ports` | Ports | Table + edit panel. | S3 |
| `/catalogs/stateroom-types` | Stateroom types | Table + edit panel (beds = guests 5+). | S3 |
| `/catalogs/entertainment` | Entertainment types | Table + edit panel (fee, min age). | S3 |
| `/catalogs/packages` | Packages | Table + edit panel (category, unit, price, min age). | S3 |
| `/admin/accounts` | Staff accounts | Table: name, username, level, active, created by/at. **New staff account** panel; change level; activate/deactivate. Passenger accounts are managed from the passenger page, not here. | S2 |

`/catalogs` and `/fleet` share one sidebar entry each. The catalogs page uses tabs that are real routes.

### Passenger portal (`P` only, separate warm brand)
A passenger can be in groups on more than one trip, so the portal is scoped by trip in the same way as the staff console.

| Route | Purpose | Primary content |
|---|---|---|
| `/portal` | Entry | With one trip, redirects to it. With several, shows a short list (upcoming first, then past) to choose from. |
| `/portal/trips/:tripId` | Trip overview | Ship, dates, start → end port, cabin + cabin-mates, group, balance. |
| `/portal/trips/:tripId/itinerary` | Itinerary | Port calls with arrival/departure. |
| `/portal/trips/:tripId/dining` | Packages & venue access | Purchased packages; ship's restaurants with *included / not included* derived from packages; hours. |
| `/portal/trips/:tripId/activities` | Entertainment | Reservations the passenger is a guest on (date/time, activity, fee). |
| `/portal/trips/:tripId/statement` | Statement | The group's line items and payments, and the balance (same figures as staff statement). |
| `/portal/account` | Profile | Contact details edit (email change also changes login username, so the passenger is warned first); change password. |

Portal nav: a top bar (brand · trip name · Overview · Itinerary · Dining · Activities · Statement · Account), not a sidebar. View-only apart from Account.

### Route → slice coverage
S1 `/login`, `/change-password` · S2 `/admin/accounts` · S3 `/catalogs/*` · S4 `/fleet*` · S5 `/trips`, `…/itinerary` · S6 `…/pricing` · S7 `/passengers*` · S8 `…/groups`, workspace Members · S9 Cabins + Occupancy + `…/manifest` · S10 Packages · S11 Entertainment · S12 Payments + Statement · S13 `/portal*` · S14 Ctrl+K.

### Decisions (reviewed with user 2026-12-06)
1. **Cabin manifest:** added at `…/manifest`. All staff can view it, read-only. Owned by S9.
2. **Check-in** happens inside the group workspace's Entertainment section. There's no separate check-in route.
3. **BOOKINGS_ONLY** can view `/trips` and `…/itinerary` read-only.
4. **Portal statement** shows the whole group's charges and payments, the same as the staff statement.

---

## System (D2)

Applies to every screen. Two themes share one component library: **CARE Staff** for the console and **CARE Portal** for passengers. Both extend Astryx `neutral` through `defineTheme({ extends: neutralTheme, … })` in `client/src/ui/theme/` (owned by F6). Changes go through the theme. Pages never override tokens or hard-code values (Astryx rule, hallmark Floor 1).

Light mode only for v1. The tokens still come in light/dark pairs, so dark mode can be added later without touching any page.

**Theme update (user decision, 2026-12-06).** Both themes now take a hallmark theme at app scope: the theme lends palette, faces, radius and surfaces; layout, density and every pattern below stay as written. This supersedes the colour and type values in §Colour, §Type and the portal table further down (the status meanings still hold).
- **CARE Staff = hallmark Refract (pool).** Sunlit paper `oklch(98.2% 0.006 95)`, deep pool-blue ink `oklch(23% 0.035 245)`, one water-blue accent `oklch(50% 0.12 234)` for the primary action, selection, focus and links. The sidebar sits on the pool's shade `oklch(95.2% 0.018 212)`. Funnel Display (400 for page titles, 500 for small heads) over Funnel Sans. Pill buttons, 12px wells, 22px panels, shadows tinted by the water. Refract's live caustic light is left out: in the console, motion is state only.
- **CARE Portal = hallmark Loom (ecru).** Ecru paper `oklch(95.5% 0.014 85)` with sand steps, warm near-black ink, one deep indigo `oklch(34% 0.115 267)` as a fill or a line, never a wash. Libre Caslon Display for level-1 titles only (it breaks up under 32px) over Hanken Grotesk. Square corners, flat, no shadows; depth is a paper step.
- Fonts load from Google Fonts in `client/index.html`. Values live in `client/src/ui/theme/careStaff.ts` and `carePortal.ts`.

### Staff console: direction
- **Product:** the booking desk and fleet planner that cruise-line staff work in all day.
- **Character:** exact, calm, ledger-like.
- **World:** the purser's office: manifests, cabin keys, ledgers.
- **Moment:** the group **Statement**. It's the one place where figures get full typographic care: aligned columns, clear subtotals and the balance set largest.
- **Signature:** a **cabin tag**. Cabin numbers are always set in tabular mono inside a hairline-bordered tag (`742`), wherever a cabin appears: tables, the occupancy view, Ctrl+K results, panel titles. Nothing else uses this treatment.

### Colour
| Role | Token | Value (from the neutral ramps) | Use |
|---|---|---|---|
| App background | `--color-background-body` | neutral 95 `#f1f1f1` | Behind the sidebar and page |
| Content surface | `--color-background-surface` | white | Page body, tables, side panels |
| Hairline | `--color-border` | black at 8% | Row dividers, panel edges |
| Text | `text-primary` / `text-secondary` / `text-disabled` | neutral 0 / 30 / 60 | Three text roles only |
| **Accent** (override) | `--color-accent`, `--color-text-accent`, focus ring | **blue 40 `#005cb8`** (6.3:1 on white), white text on it | Primary button, selected nav row, links, focus ring, checked controls. Nothing else |
| Accent muted | `--color-accent-muted` | blue 95 `#e8f2ff` | Selected table row, the current group in a list |

Theme change: neutral's accent is near-black. CARE changes it to one deep blue, so the primary action and the current selection stand out on a grey screen. Everything else stays grey.

**Status colours carry meaning only, and only in text, icons or a StatusDot next to a word. A status colour never fills a row, card or header.**

| Meaning | Colour | Where it appears |
|---|---|---|
| Blocked (hard rule) | error | Inline reason under a disabled control; field error |
| Check this (soft rule) | warning | Inline warning; balance owing |
| Done / clear | success | Paid in full; account active |
| Information | info | Neutral notices, such as "Prices suggested from base" |
| Inactive / not applicable | gray | Inactive account, cabin not offered |

### Domain statuses
| Thing | States (label as shown) | Treatment |
|---|---|---|
| Group balance | `Owing $1,240.00` · `Paid in full` · `In credit $50.00` | Warning text, success text, info text |
| Priced cabin (manifest, pricing, booking) | `Available` · `Booked: Patel family` (group link) · `Not offered` | Primary text, secondary text plus link, disabled text |
| Bed use | `2 of 2 beds` · `1 of 2 beds` · `under 5, no bed` | Secondary text; error colour only when an add would go over |
| Ship | `Editable` · `Locked by Mediterranean Spring 26` | Lock icon plus secondary text; a Banner on the ship page |
| Trip | `Upcoming` · `Sailing` · `Completed` (from segments vs today) | StatusDot (gray, success, gray) plus label |
| Staff/passenger account | `Active` · `Inactive` · `Password reset pending` | StatusDot (success, gray, warning) plus label |
| Entertainment guest (after B1) | `Reserved` · `Checked in, $25.00` | Text only |

### Type
- **Family:** Figtree, the theme's face. One family for everything. Figures use `font-variant-numeric: tabular-nums` everywhere. The platform mono appears in one place only: the cabin tag.
- **Scale:** Astryx geometric scale, 14px base.

| Use | Token | Size / weight |
|---|---|---|
| Page title | `heading-2` | 20px / 600 |
| Section title (workspace sections, panel title) | `heading-4` | 14px / 600 |
| Body, table cells, inputs | `body` | 14px / 400 |
| Labels (form, page-header facts) | `label` | 14px / 500 |
| Supporting (help text, meta, table header) | `supporting` | 12px / 400, secondary |
| Statement balance | `heading-1` | 24px / 600, tabular |

- Headings use one weight (600) and one colour. Hierarchy comes from size and colour, not extra weights.
- **Sentence case everywhere**, including table headers, nav section labels and buttons. No uppercase or letter-spaced labels and no italics for emphasis (hallmark Floor 9).
- 14px body breaks hallmark's 16px floor for pages. The waiver: this is a dense working tool, and 14px is the Astryx app default. The portal uses 16px.

### Spacing & density
Everything is on the 4px grid and uses Astryx `--spacing-*` steps through component props. There are no one-off values.

| Area | Value |
|---|---|
| Sidebar | 248px wide; nav rows 32px tall with a 2px gap; section label 24px above its items and 8px below |
| Page padding | `spacing-6` (24px) |
| Between page sections | `spacing-8` (32px); within a section `spacing-3` (12px) |
| Side panel padding | `spacing-5` (20px); between form fields `spacing-4` (16px) |
| Controls | `--size-element-md` 32px; inside table rows `sm` 28px |
| Tables | Astryx `density="compact"` everywhere in the console |
| Content width | The page fills the space beside the sidebar up to 1440px; beyond that the gutters grow |

Radius and shadow come from the neutral theme: element 10px, container 12px, inner 6px. Shadows appear only on floating layers (popover, side panel, command bar, toast). Page surfaces are separated by hairlines and the grey/white step, never by shadow.

### Icons
Lucide, through the theme: 16px, 1.5 stroke, secondary colour, at a fixed width so labels line up. Used only where they add meaning: nav items, lock, rule notices, sort, close. No icons in table cells or section titles. No emoji anywhere.

### Patterns (built once in `client/src/ui`, F6)
**PageHeader.** The title is left-aligned. Key facts sit in a row of label/value pairs (`Ship Aurora`, `Dates 12–19 Apr 2026`, `Nights 7`), never a "·"-joined string. Actions sit at the right, with at most one primary button.

**DataTable** (Astryx `Table`, compact)
- Text is left-aligned. Money, counts and nights are right-aligned and tabular.
- The header row is sticky and uses the supporting style, sentence case. Rows are split by hairlines, with no zebra striping.
- Clicking a row opens its record: a page for ship, trip or group; the side panel for single rows.
- A filter bar sits above the table: a search input (focus with `/`) plus at most three filters, with the result count at the right in secondary text.
- Sortable columns follow the obvious default, such as cabins by deck then number, and groups by name.
- No pagination below 200 rows; above that, use `useTablePagination` at 100 per page.
- Empty state: one sentence saying what's missing, plus the create action, such as "No groups on this trip yet" with an **New group** button. No illustration.

**SidePanel** (Astryx `Drawer`, right side, 480px)
- The title says what you're doing, such as "New passenger" or "Edit cabin 742".
- One column of fields, with the footer pinned: primary action on the right, Cancel next to it.
- Esc or Cancel closes it. If there are unsaved changes, an inline "Discard changes?" row appears in the footer (not a browser dialog).
- After saving, the panel closes and the affected row is selected (accent muted) for 2s.

**FormField**
- The label sits above the field. Optional fields add "(optional)" to the label; there are no asterisks.
- Help text sits below in the supporting style. A server `field` error replaces the help text in error colour.
- The first invalid field takes focus after a failed submit.

**RuleNotice** (STACK rule codes R1–R10)
- *Hard rule:* the action is disabled up front, and the reason sits directly under it in error text with a 16px icon, naming the conflict. Example: "Ana Ruiz is already in Patel family on this trip". If the server still returns `RULE_VIOLATION`, the same text appears in the same place.
- *Soft rule:* the action stays enabled, and a warning line sits under it. Example: "4 groups are booked on this trip. Changing the nights from 7 to 8 changes their statements."
- *Page-level state* (locked ship, check-in waiting on B1): one Astryx `Banner` under the PageHeader.

**Money / DateTime**
- Money is always USD with 2 decimals (`$1,240.00`); negative amounts use a minus sign (`−$50.00`), never brackets or red.
- Dates are `12 Apr 2026` and datetimes `12 Apr 2026, 17:00`, in 24h ship time.
- Date ranges are `12 to 19 Apr 2026` (`28 Apr to 3 May 2026` across months). Nights are `7 nights`. An empty value is `None` (`EMPTY_VALUE`).

**People.** Names display as `First Last` and sort by last name. Age is shown wherever eligibility matters: `Mia Patel, 4`.

**Feedback.** Inline first. A toast only confirms an action whose result is off-screen, such as "Payment of $500.00 recorded". Toasts disappear after 4s and never carry errors.

**Keyboard.** `Ctrl+K` opens the command bar. `/` focuses the page search. `N` starts the page's create action. `Esc` closes the panel or command bar. `Enter` submits the panel. Shortcuts appear as Astryx `Kbd` keycaps in tooltips and in the command bar.

### Copy
- Plain, terse, sentence case. No exclamation marks, greetings, "Oops" or "Successfully…".
- **No em dashes (—) or en dashes (–) anywhere in UI text** (hallmark Floor 19; user decision 2026-12-06). Use "to" for ranges, "None" for empty values, and a comma, colon or full stop instead of a dash in sentences. Plain hyphens in names are fine. The wireframes below were drawn before this rule: read any — or – in them as "None" or "to".
- Buttons are verb plus noun: **Add member**, **Book cabin**, **Record payment**, **Create portal account**.
- Errors say what happened and what to do, naming the real thing. For example: "Cabin 742 has 2 of 2 beds used. Assign Leo to another cabin or book a larger one."
- Titles name the thing (`Patel family`, `Cabin pricing`), never "Welcome" or "Dashboard".
- Use the business's words: group, lead, cabin (not stateroom in the UI; "stateroom type" stays in the admin catalog), port call, package, reservation.

### Motion
Colour, background and opacity transitions run at 120ms. The side panel and command bar enter with transform and opacity at 180ms on the theme ease. Nothing loops, nothing scales on hover, there's no `transition: all`, and under `prefers-reduced-motion` everything is instant.

---

### Passenger portal: CARE Portal theme
- **Product:** a passenger's view of the cruise they're booked on.
- **Character:** warm, unhurried, exact.
- **World:** the ship's printed stationery: boarding card, daily programme, cream paper, dark ink.
- **Moment:** the **boarding card** on the trip overview. It's one object holding ship, dates, start port to end port, cabin and cabin-mates. It's the only place in the portal with a filled surface.
- **Signature:** the **route line**. Port calls are drawn as a thin vertical line with a node per port, in the itinerary and in compact form on the boarding card.

| Role | Value | Notes |
|---|---|---|
| Body background | `#fbf8f3` (warm paper) | Overrides `--color-background-body` |
| Surface | white | Content blocks |
| Text primary / secondary | `#2a2520` / `#6b6258` | 14.3:1 and 5.6:1 on paper |
| **Accent** | **terracotta `#a84b26`**, white text | 5.4:1 on paper. Links, primary button, route-line nodes, the boarding card's rule |
| Hairline | primary text at 10% | |
| Status | Same meanings as staff, from the neutral theme's status tokens | |

- **Type:** Source Serif 4 (400/500, self-hosted with `@fontsource`) for page titles and the boarding card's ship name only. Figtree for everything else. **Body is 16px**, built from the scale base set to 16 in the portal theme.
- **Layout:** a top bar (wordmark, then the trip name, then the section links, with Account on the right) over a single centred column, max 1120px. There's no sidebar.
- **Density:** Astryx `balanced` tables; 24–32px between blocks.
- **Copy:** warmer, but still plain. "Your cabin", "Dining & bars", "What's included". No exclamation marks or welcome banners. Empty states say what to do: "No activities reserved. Ask at the guest services desk to book one."

### hallmark / unslop check (this spec)
- **Followed:** every value comes from tokens. There's one accent per theme. Labels and table headers are sentence case. There are no "·"-joined meta strings, cards inside cards, gradients, glows or emoji. Every control has focus-visible. There's no looping motion or `transition: all`. There's one moment and one signature per theme.
- **Waived:** body text is 14px in the staff console (a dense tool; Astryx app default).
- **Not applicable:** hero and landing rules (Floor 12–13), because neither surface is a landing page. Floor 14's capped container is handled by the 1440px and 1120px max widths.
- **Verified per screen** in Q3 with `/hallmark audit` and `/unslop`.

**Reviewed with user 2026-12-06:** staff accent deep blue `#005cb8`; portal terracotta with Source Serif 4 titles; staff body 14px with compact tables; light mode only for v1.

## Wireframes (D3)

Low-fidelity layouts at 1440 × 900. They fix structure, order and behaviour; visual details come from §System. All five use one example: trip **Mediterranean Spring 26** on **Aurora**, 12–19 Apr 2026, 7 nights, Barcelona → Civitavecchia. `[742]` is the cabin tag. `( )` is a button, `( **Label** )` is the page's primary action, `[▾]` is a select, `☐/☑` are checkboxes, and `⊘` is disabled with a reason.

### W1 Group workspace — `/trips/:tripId/groups/:groupId`

```
┌ Sidebar ┐┌───────────────────────────────────────────────────────────────────────────────────────────┐
│         ││ Groups / Patel family                                                                       │
│         ││ Patel family                                                       ( Record payment )       │
│         ││ Lead  Priya Patel    Members  5    Cabins  2    Balance  Owing $1,579.00                    │
│         ││─────────────────────────────────────────────────────────────────────────────────────────────│
│         ││ Members      5  │ Members                                              ( Add member )       │
│         ││ Cabins       2  │ Name             Age  Lead   Email                 Phone            Cabin  │
│         ││ Occupancy       │ Priya Patel       41  Lead   priya.patel@mail.com  +44 7700 900123  [742]  │
│         ││ Packages     3  │ Raj Patel         43         raj.patel@mail.com    +44 7700 900456  [742]  │
│         ││ Entertainment 2 │ Anya Patel        15         anya.patel@mail.com   +44 7700 900234  [744]  │
│         ││ Payments     2  │ Mia Patel          4         mia.patel@mail.com    +44 7700 900235  [742]  │
│         ││ Statement       │ Kamala Shah       71         k.shah@mail.com       +44 7700 900789  [744]  │
│         ││                 │                                                                           │
│         ││  (sticky index; │ Cabins                                                ( Book cabin )      │
│         ││   current       │ Cabin  Deck  Type         Location  Beds          Per night  Nights  Total │
│         ││   section in    │ [742]    7   Balcony      Right     2 of 2 beds     $310.00       7 $2,170.00│
│         ││   accent)       │ [744]    7   Ocean view   Left      2 of 2 beds     $240.00       7 $1,680.00│
│         ││                 │                                                                           │
│         ││                 │ Occupancy                                                                 │
│         ││                 │ Name          Age  Cabin                                                  │
│         ││                 │ Priya Patel    41  [742 ▾]                                                │
│         ││                 │ Raj Patel      43  [742 ▾]                                                │
│         ││                 │ Mia Patel       4  [742 ▾]   under 5, no bed                              │
│         ││                 │ Anya Patel     15  [744 ▾]                                                │
│         ││                 │ Kamala Shah    71  [744 ▾]                                                │
│         ││                 │   options: 742 Balcony, 2 of 2 beds used  ⊘ full                          │
│         ││                 │            744 Ocean view, 2 of 2 beds used  ⊘ full                       │
│         ││                 │            Not assigned                                                   │
│         ││                 │                                                                           │
│         ││                 │ Packages              Drinks classic  Wi-Fi trip  Bar premium   Member   │
│         ││                 │                       $55/night       $89/trip    $79/night,21+ total    │
│         ││                 │ Priya Patel, 41       ☑               ☐           ☐             $385.00   │
│         ││                 │ Raj Patel, 43         ☑               ☐           ☐             $385.00   │
│         ││                 │ Anya Patel, 15        ☐               ☑           ⊘ needs 21+    $89.00   │
│         ││                 │ Mia Patel, 4          ⊘ under 5       ⊘ under 5   ⊘ under 5       —      │
│         ││                 │ Kamala Shah, 71       ☐               ☐           ☐                —      │
│         ││                 │                                                                           │
│         ││                 │ Entertainment                                   ( New reservation )       │
│         ││                 │ [Banner] Check-in and charged fees wait on a schema change (B1).          │
│         ││                 │ Activity            When                 Guests      Fee each   Total     │
│         ││                 │ Spa thermal suite   14 Apr 2026, 10:00   2 of 5      $45.00     $90.00    │
│         ││                 │ Climbing wall       15 Apr 2026, 16:00   3 of 5      $0.00      $0.00     │
│         ││                 │                                                                           │
│         ││                 │ Payments                                       ( Record payment )         │
│         ││                 │ Date          Method    Amount                                            │
│         ││                 │ 12 Jan 2026   Credit    $1,500.00                                         │
│         ││                 │ 2 Mar 2026    Credit    $2,000.00                                         │
│         ││                 │                                                                           │
│         ││                 │ Statement                                                                 │
│         ││                 │ Cabins                                                                    │
│         ││                 │   [742] Balcony, $310.00 × 7 nights                         $2,170.00     │
│         ││                 │   [742] Extra guests, $20.00 × 2 guests × 7 nights            $280.00     │
│         ││                 │   [744] Ocean view, $240.00 × 7 nights                      $1,680.00     │
│         ││                 │ Packages                                                                  │
│         ││                 │   Drinks classic, $55.00 × 7 nights × 2 guests                $770.00     │
│         ││                 │   Wi-Fi trip, $89.00 × 1 guest                                 $89.00     │
│         ││                 │ Entertainment                                                             │
│         ││                 │   Spa thermal suite, $45.00 × 2 guests                         $90.00     │
│         ││                 │   Climbing wall, $0.00 × 3 guests                               $0.00     │
│         ││                 │ Charges                                                     $5,079.00     │
│         ││                 │ Payments                                                   −$3,500.00     │
│         ││                 │ Balance owing                                              $1,579.00      │
└─────────┘└─────────────────┴───────────────────────────────────────────────────────────────────────────┘
```
**Behaviour**
- The page scrolls as one column. A 168px sticky index on the left shows each section with its count and highlights the section in view; clicking jumps to it and updates the hash (`#packages`). The header, including **Balance**, stays sticky, and every save refreshes it.
- **Members.** **Add member** opens a side panel that searches the directory by email or phone. If no one matches, the same panel switches to the new-passenger form. A passenger already in another group on this trip is shown but disabled: "⊘ In Garcia party on this trip" with a link to that group (R1). **Make lead** is a row action (on hover or focus). It moves the lead in one step, so there is always exactly one.
- **Cabins.** **Book cabin** opens a side panel listing the trip's priced, unbooked cabins, filterable by type, deck and location, with multi-select. Each row shows its price per night and beds. A cabin booked by another group is shown disabled with that group's name, so staff can tell a customer why it's taken.
- **Occupancy.** One row per member with a cabin select. This is the fastest way to work by keyboard: Tab, then type the cabin number. Options that would go over the cabin's beds are disabled with "2 of 2 beds used" (R2). Under-5s never count toward beds and are always allowed. Only this group's booked cabins are offered (R7).
- **Packages.** A grid of members × packages. Ticking a box sells the package to that guest for the whole trip and saves at once; unticking is blocked until B2 is resolved. Disabled cells give the reason, worked out at the trip start date (R6, MIN_AGE). Column headers show price and unit, and the last column shows each member's total.
- **Entertainment.** **New reservation** opens a panel with the activity, date and time, and a member checklist. Under-age members are disabled with "⊘ needs 18+" (MIN_AGE). Until B1 is settled, the fee follows the fallback (`FEE_USD` × guests) and the Banner says so. Once B1 is done, a **Check in** column replaces the Banner.
- **Statement.** Line items come from `groupStatement()` exactly and show the working (rate × nights × guests). Amounts sit in one right-aligned tabular column, and the balance is the largest figure on the page.

### W2 Itinerary editor — `/trips/:tripId/itinerary`

```
┌ Sidebar ┐┌───────────────────────────────────────────────────────────────────────────────────────────┐
│         ││ Trips / Mediterranean Spring 26 / Itinerary                                                 │
│         ││ Itinerary                                          ( Discard )  ( **Save itinerary** )      │
│         ││ Ship  Aurora   From  Barcelona   To  Civitavecchia   Dates  12–19 Apr 2026   Nights  7      │
│         ││   (derived; updates as you type)                                                            │
│         ││─────────────────────────────────────────────────────────────────────────────────────────────│
│         ││ [Banner, error] Overlaps Aegean Highlights (18–25 Apr 2026) on Aurora. Change the dates      │
│         ││                 or the ship. (link to that trip)                                            │
│         ││                                                                                             │
│         ││  #   Port                  Arrives                Departs                Time in port       │
│         ││  1   [Barcelona       ▾]   —  embarkation         [12 Apr 2026 17:00]    —          ( ↑ )( ↓ )│
│         ││  2   [Marseille       ▾]   [13 Apr 2026 08:00]    [13 Apr 2026 18:00]    10 h       ( ↑ )( ↓ )│
│         ││  3   [Genoa           ▾]   [14 Apr 2026 08:00]    [14 Apr 2026 19:00]    11 h       ( ↑ )( ↓ )│
│         ││  4   [Naples          ▾]   [16 Apr 2026 07:00]    [16 Apr 2026 18:00]    11 h       ( ↑ )( ↓ )│
│         ││  5   [Civitavecchia   ▾]   [19 Apr 2026 06:00]    —  disembarkation      —          ( ↑ )( ↓ )│
│         ││                                                                                             │
│         ││  ( Add port call )                                                                          │
│         ││                                                                                             │
│         ││  ⚠ 4 groups are booked on this trip. Changing the nights from 7 to 8 changes their          │
│         ││    statements.                                                                              │
└─────────┘└─────────────────────────────────────────────────────────────────────────────────────────────┘
```
**Behaviour**
- You edit the whole itinerary as a draft and save it in one go, because the overlap check (R3) needs every segment. **Save itinerary** stays disabled until the draft is valid.
- Sequence numbers come from the row order. ↑ and ↓ move a row, Alt+↑/↓ does the same from the keyboard, and dragging is a later extra.
- The first row's arrival and the last row's departure are fixed as "—" with a label. Moving a row into or out of first or last place clears the field that no longer applies.
- **Inline checks:** each departure must be after its arrival, each arrival after the previous departure, at least 2 port calls, and a port can't follow itself. Each error appears under its cell.
- The derived header (From, To, Dates, Nights) recomputes on every change through `tripSummary()`.
- The overlap check runs on save and appears as one error Banner naming the conflicting trip, with a link.
- **Soft warning:** if groups are booked and the number of nights changes, a warning line appears above the save button. It doesn't block.
- **BOOKINGS_ONLY** sees the same table as plain text, with no Save, Discard, arrows or **Add port call**.
- Every row is a port call. The schema has no sea-day rows; days at sea are simply the gaps between calls.
- **New trip:** after the name and ship panel, staff land here with one empty row.

### W3 Ship cabins + bulk add — `/fleet/:shipId` (Cabins tab)

```
┌ Sidebar ┐┌───────────────────────────────────────────────────────────────────────────────────────────┐
│         ││ Fleet / Aurora                                                                              │
│         ││ Aurora                                                                                      │
│         ││ Cabins  412    Venues  9    Entertainment units  14    Status  Editable                     │
│         ││ [ Cabins ]  Entertainment units   Restaurants                                               │
│         ││─────────────────────────────────────────────────────────────────────────────────────────────│
│         ││ [Search cabin /]  Deck [All ▾]  Type [All ▾]  Location [All ▾]          412 cabins          │
│         ││                                  ( Bulk add )  ( Add row )  ( Discard )  ( **Save 3 changes** )│
│         ││  ☐  Deck  Cabin   Type              Location                                                │
│         ││  ☐    7   [742]   [Balcony       ▾] [Right   ▾]                                             │
│         ││  ☐    7   [744]   [Ocean view    ▾] [Left    ▾]   ● changed                                 │
│         ││  ☐    7   [746]   [Ocean view    ▾] [Left    ▾]                                             │
│         ││  ☐    8   [  801 ]  [Suite       ▾] [Forward ▾]   ● new                                     │
│         ││  ☐    8   [  801 ]  [Interior    ▾] [Forward ▾]   ⊘ Cabin 801 is already on this ship        │
│         ││  ...                                                                                        │
│         ││  By type   Interior 180   Ocean view 120   Balcony 84   Suite 28                            │
└─────────┘└─────────────────────────────────────────────────────────────────────────────────────────────┘

Bulk add (side panel, 480px)
┌──────────────────────────────────────────┐
│ Bulk add cabins                          │
│ Deck              [ 9 ]                  │
│ Cabin numbers     [ 901 ] to [ 940 ]     │
│ Step              [ 2 ]  (optional)      │
│ Type              [ Balcony        ▾ ]   │
│ Location          [ Right          ▾ ]   │
│──────────────────────────────────────────│
│ 20 cabins: 901, 903, 905 … 939           │
│ ⊘ 905 and 907 already exist; they'll be  │
│   skipped                                │
│──────────────────────────────────────────│
│                    ( Cancel ) ( **Add 18 cabins** ) │
└──────────────────────────────────────────┘
```
**Behaviour**
- The table works like a spreadsheet. Cells are editable in place, and arrow keys and Enter move between cells. Changed rows are marked ● changed or ● new, and nothing is written until **Save N changes**. Duplicate cabin numbers are blocked per row before saving and checked again on the server.
- **Bulk add** builds a number range on one deck, with an optional step, one type and one location. It previews the list, skips existing numbers, and adds the rows to the draft as ● new.
- **New ship** offers "Start from the default layout" (A1, editable). The ship opens with the template already in the draft, so the admin reviews it before the first save.
- **Locked ship:** a Banner reads "Structure locked: Mediterranean Spring 26 sails on Aurora. Cabins, venues and entertainment units can't change once a ship has a trip." The table is plain text, with no checkboxes, add buttons or save (R5). The server returns `STRUCTURE_LOCKED` regardless.
- No row delete until B2. Before the first save, a new row can still be cleared with "Remove new row", since nothing is stored yet.
- **Entertainment units** and **Restaurants** use the same table pattern without bulk add.

### W4 Cabin pricing — `/trips/:tripId/pricing`

```
┌ Sidebar ┐┌───────────────────────────────────────────────────────────────────────────────────────────┐
│         ││ Mediterranean Spring 26 / Cabin pricing                                                     │
│         ││ Cabin pricing                                                         ( Suggest prices )    │
│         ││ Offered  396 of 412    Booked  118    Nights  7                                             │
│         ││─────────────────────────────────────────────────────────────────────────────────────────────│
│         ││ Price ladder per type (per night)                                                           │
│         ││ Type          Forward    After      Left       Right                                        │
│         ││ Interior      $120.00    $130.00    $140.00    $150.00                                      │
│         ││ Ocean view    $200.00    $215.00    $240.00    $255.00                                      │
│         ││ Balcony       $260.00    $280.00    $300.00    $310.00                                      │
│         ││ Suite         $520.00    $560.00    $600.00    $640.00                                      │
│         ││  (lowest–highest price at each location; must rise left to right)                          │
│         ││─────────────────────────────────────────────────────────────────────────────────────────────│
│         ││ [Search /] Deck [All▾] Type [All▾] Location [All▾] Status [All▾]   ( Set price for 12 selected )│
│         ││  ☐  Cabin  Deck  Type        Location  Offered  Per night     Extra guest/night  Booked by  │
│         ││  ☐  [742]    7   Balcony     Right     ☑       [ 310.00 ]     [ 20.00 ]          Patel family│
│         ││  ☐  [744]    7   Ocean view  Left      ☑       [ 240.00 ]     [      ]           Patel family│
│         ││  ☐  [746]    7   Ocean view  Left      ☑       [ 195.00 ]     [      ]           —          │
│         ││                                  ⊘ Left must be above every Ocean view After price ($215.00)│
│         ││  ☐  [748]    7   Ocean view  Left      ☐       [        ]     [      ]           —          │
└─────────┘└─────────────────────────────────────────────────────────────────────────────────────────────┘

Suggest prices (side panel)
┌──────────────────────────────────────────┐
│ Suggest prices                           │
│ Apply to   (•) Cabins not yet priced     │
│            ( ) 12 selected cabins        │
│ Type           Forward base   Step       │
│ Interior       [ 120.00 ]     [ 10.00 ]  │
│ Ocean view     [ 200.00 ]     [ 15.00 ]  │
│ Balcony        [ 260.00 ]     [ 20.00 ]  │
│ Suite          [ 520.00 ]     [ 40.00 ]  │
│──────────────────────────────────────────│
│ Preview: Interior 120 / 130 / 140 / 150  │
│ … one line per type                      │
│ 278 cabins will be offered and priced.   │
│──────────────────────────────────────────│
│              ( Cancel ) ( **Apply** )    │
└──────────────────────────────────────────┘
```
**Behaviour**
- **Suggest prices** takes a Forward base and a step per type and fills After, Left and Right in ascending order through `suggestLocationPrices()`. By default it applies only to cabins without a price; you can choose to apply it to the selected cabins instead. It offers the cabins it prices. Everything stays editable afterwards.
- **R8 scope (assumption, needs your confirmation):** the order is checked within one stateroom type on one trip, so every Forward price must be below every After price, every After below every Left, and so on. Comparing a Suite with an Interior cabin wouldn't make sense.
- An edit that breaks the order is blocked inline, as on cabin 746, quoting the bound price. The ladder above the table shows each location's lowest and highest price, so staff can see the limits before they type.
- Only cabins on the trip's ship are listed (R4).
- **Changing the price of a booked cabin** shows a warning but doesn't block: "Patel family's statement changes by −$70.00".
- **Un-offering:** a cabin can be un-ticked only before it's saved. After that, the Offered box for that cabin is locked until B2 is resolved (withdrawing it would delete its price row). A booked cabin can never be un-offered.
- Pricing edits are saved row by row on blur, with an inline error per row. There's no page-level Save, because prices are independent of each other.

### W5 Passenger portal home — `/portal/trips/:tripId`

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ CARE     Mediterranean Spring 26    Overview  Itinerary  Dining  Activities  Statement      Account   │
├──────────────────────────────────────────────────────────────────────────────────────────────────────┤
│                       (centred column, max 1120px, warm paper background)                            │
│   Mediterranean Spring 26                         (serif title)                                      │
│                                                                                                      │
│   ┌ Boarding card (white, terracotta rule on the left) ──────────────┐  ┌ Your balance ──────────┐ │
│   │ Aurora                                       (serif)             │  │ Owing                   │ │
│   │                                                                   │  │ $1,579.00               │ │
│   │ Boards                     Returns                                │  │ Paid so far $3,500.00   │ │
│   │ Barcelona                  Civitavecchia                          │  │ ( View statement )      │ │
│   │ 12 Apr 2026, 17:00         19 Apr 2026, 06:00                     │  └─────────────────────────┘ │
│   │ ●──────●──────●──────●──────●   7 nights, 5 ports                │                              │
│   │                                                                   │  ┌ What's included ───────┐ │
│   │ Cabin [742]  Balcony, deck 7                                      │  │ Drinks classic          │ │
│   │ Sharing with Raj Patel, Mia Patel                                 │  │ Specialty dining: none  │ │
│   │ Group Patel family, lead Priya Patel                              │  │ ( See dining & bars )   │ │
│   └───────────────────────────────────────────────────────────────────┘  └─────────────────────────┘ │
│                                                                                                      │
│   Coming up                                                                                          │
│   14 Apr 2026, 10:00   Spa thermal suite         Genoa day                                           │
│   15 Apr 2026, 16:00   Climbing wall             At sea between Genoa and Naples                     │
│   ( All activities )                                                                                 │
└──────────────────────────────────────────────────────────────────────────────────────────────────────┘
```
**Behaviour**
- The page is read-only. The boarding card is the portal's one standout element. Its compact route line has one node per port call, and the full route line is on the Itinerary page.
- **Balance** shows the group's figure (D1 decision 4). Its label changes to **Paid in full** or **In credit**, using the status colours as text only.
- **What's included** lists this passenger's packages. Dining access is worked out from those packages; the Dining page lists every venue as Included or Not included.
- **Coming up** shows the passenger's next 3 reservations, with the port or "At sea" worked out from the itinerary times.
- **Empty states:** with no cabin assigned yet, the card reads "Cabin not assigned yet. Guest services will confirm it before you sail." With no reservations, "No activities reserved."
- On first login the passenger goes to `/change-password` before any of this.

### Signed off (user, 2026-12-06)
1. **R8 scope:** the price order is checked within each stateroom type on a trip (W4).
2. **Removal before B2:** only unsaved draft rows can be cleared. Nothing saved can be removed (W1, W3, W4).
3. **Saving model:** the itinerary (W2) and ship cabins (W3) use a draft with one Save. Packages (W1) and pricing (W4) save immediately.
4. **Children's email and phone:** logged as B4 in `PENDING.md`. Until it's resolved, the UI requires both fields, as the schema does.
