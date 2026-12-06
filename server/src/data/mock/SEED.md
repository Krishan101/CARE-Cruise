# Mock seed (DATA_SOURCE=mock) — dev only

Built by `seed.ts` at startup. Deterministic, FK-consistent and CHECK-valid (checked by `seed.test.ts`).
Data is invented (PENDING.md A2). Every server restart resets it.

## Dev credentials (plaintext, dev only)

| Username | Password | Account | Notes |
|---|---|---|---|
| `admin` | `care-admin-1` | STAFF · ADMIN | Alex Morgan, CREATED_BY null |
| `planner` | `care-planner-1` | STAFF · TRIPS_AND_BOOKINGS | Jordan Lee |
| `desk` | `care-desk-1` | STAFF · BOOKINGS_ONLY | Sam Rivera |
| `former` | `care-former-1` | STAFF · BOOKINGS_ONLY | **inactive**, can't log in |
| `priya.patel@mail.com` | `19840903` | PASSENGER (Priya Patel) | DOB password (`defaultPassengerPassword`), `MUST_CHANGE_PASSWORD='T'` |
| `chidi.okafor@mail.com` | `care-guest-1` | PASSENGER (Chidi Okafor) | reset already done |

## Scenario

- **Ships:** Aurora (id 1, has trips → locked) and Meridian (id 2, no trips → editable). Both use the default layout
  (`server/src/data/default-layout.ts`): 360 cabins on decks 5–10, numbered `<deck><nn>` — 01–12 Forward,
  13–24 After, 25–42 Right, 43–60 Left; 7 entertainment units; 9 venues (Deck Café is 24h).
- **Trips on Aurora:** 1 Mediterranean Spring 26 (12–19 Apr 2026, Barcelona → Civitavecchia, 7 nights, 348/360
  cabins priced) · 2 Aegean Highlights (back-to-back from Civitavecchia 19 Apr 17:00 → Piraeus 26 Apr, decks 5–7
  priced) · 3 Winter Sun 25 (6–13 Dec 2025, completed).
- **Prices** follow one R8 ladder per type (Forward < After < Left < Right), e.g. Balcony 260/280/300/310 (+$20
  extra guest), Ocean view 200/215/240/255.
- **Groups:** 1 Patel family (DESIGN.md W1: 742 + 744, balance $1,579.00 owing) · 2 Garcia party (friends, Diego
  is 20, owing) · 3 Okafor honeymoon (paid in full) · 4 Lindqvist family (teen, $216.00 in credit) · 5 Rossi family
  (teen, nothing paid) — all on Spring 26 · 6 Navarro sisters on Aegean (Sofia Navarro is also in Garcia party,
  for R1) · 7 Hughes party on Winter Sun 25. Passengers 22–31 are in no group.
