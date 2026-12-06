# CARE — Pending confirmations

Things we've parked and must confirm before they ship. Check this at the start of every work session.
Status: **OPEN** (waiting) · **ASSUMED** (we're building on a stated assumption until confirmed) · **DONE**.

| # | Item | Waiting on | Status | Blocks |
|---|---|---|---|---|
| B1 | **Entertainment check-in fee storage.** Schema has nowhere to record a check-in or the fee actually charged. Ask: add `CHECKED_IN_AT` (timestamp, nullable) + `FEE_CHARGED_USD` (NUMBER(8,2), nullable, ≥0) to `AK_ENT_RESERVATION_GUEST`. Fallback if refused: fee = `FEE_USD` × guest rows, no check-in step, no override. | DB teammate (user is asking) | OPEN — asked 2026-12-06 | S11 check-in, S12 entertainment line |
| B2 | **Delete / cancel / soft-delete policy** for bookings, members, reservations, groups, trips. | DB teammate | OPEN | All removal UI |
| B3 | **MySQL connection details + deployed DB.** | DB teammate | OPEN | Q4 (MySQL data layer) only |
| B4 | **Passenger EMAIL/PHONE are NOT NULL + UNIQUE for every passenger, including small children.** Staff must invent a distinct email and phone for a 4-year-old. Ask: make them nullable for minors (UNIQUE still allows multiple NULLs in MySQL), or confirm as designed. | DB teammate (user is asking) | OPEN, raised 2026-12-06 | S7 passenger create, W1 Add member |
| A1 | **Default ship layout** (cabin counts per type/deck, entertainment units, 9 restaurants). Business case not available. We'll draft a plausible default template from the Part 1 report (7 stateroom types, 9 venues: buffet, 5 specialty — Italian, Mexican, La-carte, Japanese, Chinese — café, 2 bars) and mark it editable. | User / teammate to confirm numbers later | ASSUMED | S4 template, mock seed |
| A2 | **Sample data.** `AK_Project_Part1_data_mysql.sql` not available; mock seed is invented, FK-consistent and CHECK-valid. Names/IDs will differ from the real DB. | — | ASSUMED | Nothing (mock only) |
| A3 | **Passenger self-edit of contact details** — handoff says "optionally". Planned: allowed; editing email also updates `AK_USER_ACCOUNT.USERNAME`. | User | ASSUMED | S13 |
| A4 | **Entertainment `MIN_AGE`** isn't in the handoff's §7 rule list but exists in the schema. Planned: enforce when adding reservation guests. | User | ASSUMED | S11 |
| A5 | **Default passenger password format.** Handoff only says "derived from date of birth". Planned: `YYYYMMDD` (e.g. 1985-03-14 → `19850314`), in one function (`defaultPassengerPassword`). | User / teammate | ASSUMED | S7, S1 |
