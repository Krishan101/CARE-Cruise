# CARE — Schema reference (read-only)

Transcribed from the Part 1 report (`ak_project_part1.pdf`, §7 DDL). **The database belongs to the DB teammate — never change it from the app side.** `shared/src/schema/` must mirror this exactly. If this file and the live DB disagree, the DB wins; report the difference.

Types: `ID` = integer surrogate (NUMBER(10); AUTO_INCREMENT in MySQL). `T/F` = CHAR(1) boolean. `?` = nullable. Money = NUMBER(8,2) / (10,2).

## Global catalogs
**AK_SHIP** — `SHIP_ID` PK · `SHIP_NAME` varchar(80)

**AK_PORT** — `PORT_ID` PK · `PORT_NAME` (100) · `STREET_ADDRESS` (150) · `CITY` (60) · `STATE?` (60) · `COUNTRY` (60) · `POSTAL_CODE?` (12) · `NEAREST_AIRPORT_NAME` (100) · `NUM_PARKING_SPOTS` int ≥0

**AK_STATEROOM_TYPE** — `STATEROOM_TYPE_ID` PK · `TYPE_NAME` (60) · `SIZE_SQFT` int >0 · `NUM_BEDS` int >0 (guests 5+) · `NUM_BATHROOMS` decimal(2,1) >0 · `NUM_BALCONIES` int ≥0

**AK_ENTERTAINMENT** — `ENTERTAINMENT_ID` PK · `ENTERTAINMENT_NAME` (60) · `FEE_USD` money ≥0 (0 = free) · `MIN_AGE?` int ≥0

**AK_PACKAGE** — `PACKAGE_ID` PK · `PACKAGE_NAME` (80) · `PACKAGE_CATEGORY` ∈ BEVERAGE|INTERNET|DINING · `PRICING_UNIT` ∈ PER_NIGHT|PER_TRIP · `PRICE_USD` money ≥0 (per guest) · `MIN_AGE?` int ≥0 (NULL ⇒ general 5+ rule)

## Per-ship structure (locked once ship has a trip — R5)
**AK_STATEROOM** — `STATEROOM_ID` PK · `SHIP_ID` FK · `STATEROOM_TYPE_ID` FK · `LOCATION` ∈ FORWARD|AFTER|LEFT|RIGHT · `DECK_NUMBER` int >0 · `CABIN_NUMBER` (10) · UNIQUE(`SHIP_ID`,`CABIN_NUMBER`)

**AK_ENTERTAINMENT_UNIT** — PK(`SHIP_ID` FK, `ENTERTAINMENT_ID` FK, `UNIT_SEQ` int) · `FLOOR_NUMBER` int >0

**AK_RESTAURANT** — `RESTAURANT_ID` PK · `SHIP_ID` FK · `RESTAURANT_NAME` (80) · `CATEGORY` ∈ BUFFET|SPECIALTY|CAFE|BAR · `CUISINE?` (40, specialty only) · `FLOOR_NUMBER` int >0 · `OPEN_TIME` / `CLOSE_TIME` varchar(8) `HH:MM:SS` (24h venue = 00:00:00–23:59:59) · `SERVES_DESC?` (80)

## People & accounts
**AK_PASSENGER** — `PASSENGER_ID` PK · `FIRST_NAME` (60) · `LAST_NAME` (60) · `DATE_OF_BIRTH` date · `GENDER` ∈ MALE|FEMALE|OTHER · `NATIONALITY` (60) · `EMAIL` (120) UNIQUE, pattern `^[^@\s]+@[^@\s]+\.[^@\s]+$` · `PHONE` (20) UNIQUE, pattern `^\+?[0-9 ()-]{7,20}$` · `STREET_ADDRESS` (150) · `CITY` (60) · `STATE?` (60) · `COUNTRY` (60) · `POSTAL_CODE?` (12)

**AK_USER_ACCOUNT** (supertype) — `ACCOUNT_ID` PK · `USERNAME` (120) UNIQUE, len ≥3 (passenger email for passenger accounts) · `PASSWORD_HASH` (255) · `IS_ACTIVE` T/F · `MUST_CHANGE_PASSWORD` T/F · `CREATED_DATE` timestamp · `CREATED_BY?` FK→AK_USER_ACCOUNT · `ACCOUNT_TYPE` ∈ STAFF|PASSENGER

**AK_STAFF_ACCOUNT** — `ACCOUNT_ID` PK/FK · `FIRST_NAME` (60) · `LAST_NAME` (60) · `PERMISSION_LEVEL` ∈ ADMIN|TRIPS_AND_BOOKINGS|BOOKINGS_ONLY

**AK_PASSENGER_ACCOUNT** — `ACCOUNT_ID` PK/FK · `PASSENGER_ID` FK UNIQUE (1:1)

## Trips
**AK_TRIP** — `TRIP_ID` PK · `SHIP_ID` FK · `TRIP_NAME` (100). *No dates stored — start/end/nights derive from segments.*

**AK_TRIP_SEGMENT** — PK(`TRIP_ID` FK, `SEGMENT_SEQUENCE` int) · `PORT_ID` FK · `ARRIVAL_DATETIME?` (NULL on first) · `DEPARTURE_DATETIME?` (NULL on last) · departure > arrival when both set

## Groups & booking
**AK_GUEST_GROUP** — `GROUP_ID` PK · `TRIP_ID` FK · `GROUP_NAME` (100) · `GROUP_TYPE?` (30, e.g. FAMILY, FRIENDS)

**AK_GROUP_MEMBER** — PK(`GROUP_ID` FK, `PASSENGER_ID` FK) · `IS_LEAD` T/F

**AK_TRIP_STATEROOM** (price list) — PK(`TRIP_ID` FK, `STATEROOM_ID` FK) · `PRICE_PER_NIGHT_USD` money ≥0 · `EXTRA_PRICE_PER_PAX_NIGHT?` money ≥0

**AK_STATEROOM_BOOKING** — PK(`TRIP_ID`,`STATEROOM_ID`) FK→AK_TRIP_STATEROOM · `GROUP_ID` FK · `BOOKING_DATE` date. *PK = one booking per trip-cabin (concurrency guard).*

**AK_CABIN_OCCUPANCY** — PK(`TRIP_ID`,`STATEROOM_ID` FK→booking, `PASSENGER_ID` FK)

**AK_PASSENGER_PACKAGE** — PK(`PASSENGER_ID` FK, `TRIP_ID` FK, `PACKAGE_ID` FK) · `PURCHASE_DATE` date

**AK_ENT_RESERVATION** — `RESERVATION_ID` PK · `GROUP_ID` FK · `ENTERTAINMENT_ID` FK · `RESERVATION_DATETIME?`

**AK_ENT_RESERVATION_GUEST** — PK(`RESERVATION_ID` FK, `PASSENGER_ID` FK)

**AK_PAYMENT** — `PAYMENT_ID` PK · `GROUP_ID` FK · `PAYMENT_DATE` date · `AMOUNT_USD` money >0 · `PAYMENT_METHOD` ∈ CASH|CREDIT|DEBIT|WALLET

## Gaps the app must work around
- **No check-in / fee-charged column** on reservations — see CHECKLIST "Blockers".
- **No delete/cancel modelling** — no delete flows until the DB owner decides.
- Passenger changing their own `EMAIL` must also update `AK_USER_ACCOUNT.USERNAME` (same transaction).
- `AK_ENTERTAINMENT.MIN_AGE` exists but isn't in the §7 rule list — app should still check it when adding reservation guests.
