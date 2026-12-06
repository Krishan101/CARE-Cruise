import bcrypt from 'bcryptjs'
import { defaultPassengerPassword } from '@care/shared/rules'
import type {
  CabinOccupancy,
  EntReservation,
  EntReservationGuest,
  Entertainment,
  GroupMember,
  GuestGroup,
  Location,
  Package,
  Passenger,
  PassengerPackage,
  Payment,
  PaymentMethod,
  Port,
  StateroomBooking,
  StateroomType,
  TripSegment,
  TripStateroom,
  UserAccount,
} from '@care/shared/schema'
import { defaultLayout, TYPE_NAMES } from '../default-layout.ts'
import type { MockTables } from './store.ts'

// Deterministic dev/test fixtures (PENDING.md A2: invented, FK-consistent, CHECK-valid).
// Plaintext dev credentials are listed in SEED.md next to this file.

/** Ids the rest of the code and tests may rely on. */
export const SEED = {
  ships: { AURORA: 1, MERIDIAN: 2 },
  trips: { SPRING_26: 1, AEGEAN: 2, WINTER_SUN_25: 3 },
  groups: { PATEL: 1, GARCIA: 2, OKAFOR: 3, LINDQVIST: 4, ROSSI: 5, NAVARRO: 6, HUGHES: 7 },
  passengers: { PRIYA: 1, RAJ: 2, ANYA: 3, MIA: 4, KAMALA: 5, SOFIA_NAVARRO: 9, CHIDI: 11 },
  accounts: { ADMIN: 1, PLANNER: 2, DESK: 3, FORMER: 4, PRIYA: 5, CHIDI: 6 },
} as const

/** Dev logins (also in SEED.md). Priya's password is her DOB via `defaultPassengerPassword`. */
export const DEV_PASSWORDS = {
  admin: 'care-admin-1',
  planner: 'care-planner-1',
  desk: 'care-desk-1',
  former: 'care-former-1',
  chidi: 'care-guest-1',
} as const

const hashCache = new Map<string, string>()
function hash(password: string): string {
  let h = hashCache.get(password)
  if (!h) {
    h = bcrypt.hashSync(password, 10)
    hashCache.set(password, h)
  }
  return h
}

// --- Catalogs -------------------------------------------------------------------------

const PORTS: Port[] = [
  { PORT_ID: 1, PORT_NAME: 'Barcelona', STREET_ADDRESS: 'Moll Adossat, Terminal D', CITY: 'Barcelona', STATE: 'Catalonia', COUNTRY: 'Spain', POSTAL_CODE: '08039', NEAREST_AIRPORT_NAME: 'Barcelona–El Prat (BCN)', NUM_PARKING_SPOTS: 1200 },
  { PORT_ID: 2, PORT_NAME: 'Marseille', STREET_ADDRESS: 'Terminal Croisières, Chemin du Littoral', CITY: 'Marseille', STATE: "Provence-Alpes-Côte d'Azur", COUNTRY: 'France', POSTAL_CODE: '13016', NEAREST_AIRPORT_NAME: 'Marseille Provence (MRS)', NUM_PARKING_SPOTS: 650 },
  { PORT_ID: 3, PORT_NAME: 'Genoa', STREET_ADDRESS: 'Ponte dei Mille, Stazione Marittima', CITY: 'Genoa', STATE: 'Liguria', COUNTRY: 'Italy', POSTAL_CODE: '16126', NEAREST_AIRPORT_NAME: 'Genoa Cristoforo Colombo (GOA)', NUM_PARKING_SPOTS: 400 },
  { PORT_ID: 4, PORT_NAME: 'Naples', STREET_ADDRESS: 'Stazione Marittima, Molo Angioino', CITY: 'Naples', STATE: 'Campania', COUNTRY: 'Italy', POSTAL_CODE: '80133', NEAREST_AIRPORT_NAME: 'Naples Capodichino (NAP)', NUM_PARKING_SPOTS: 300 },
  { PORT_ID: 5, PORT_NAME: 'Civitavecchia', STREET_ADDRESS: 'Largo della Pace, Molo Vespucci', CITY: 'Civitavecchia', STATE: 'Lazio', COUNTRY: 'Italy', POSTAL_CODE: '00053', NEAREST_AIRPORT_NAME: 'Rome Fiumicino (FCO)', NUM_PARKING_SPOTS: 900 },
  { PORT_ID: 6, PORT_NAME: 'Piraeus', STREET_ADDRESS: 'Akti Miaouli 10', CITY: 'Piraeus', STATE: 'Attica', COUNTRY: 'Greece', POSTAL_CODE: '18538', NEAREST_AIRPORT_NAME: 'Athens Eleftherios Venizelos (ATH)', NUM_PARKING_SPOTS: 800 },
  { PORT_ID: 7, PORT_NAME: 'Mykonos', STREET_ADDRESS: 'New Port, Tourlos', CITY: 'Mykonos', STATE: 'South Aegean', COUNTRY: 'Greece', POSTAL_CODE: '84600', NEAREST_AIRPORT_NAME: 'Mykonos (JMK)', NUM_PARKING_SPOTS: 120 },
  { PORT_ID: 8, PORT_NAME: 'Santorini', STREET_ADDRESS: 'Old Port of Fira', CITY: 'Fira', STATE: 'South Aegean', COUNTRY: 'Greece', POSTAL_CODE: '84700', NEAREST_AIRPORT_NAME: 'Santorini (JTR)', NUM_PARKING_SPOTS: 0 },
  { PORT_ID: 9, PORT_NAME: 'Valletta', STREET_ADDRESS: 'Valletta Waterfront, Pinto Wharf', CITY: 'Floriana', STATE: null, COUNTRY: 'Malta', POSTAL_CODE: 'FRN 1914', NEAREST_AIRPORT_NAME: 'Malta International (MLA)', NUM_PARKING_SPOTS: 250 },
  { PORT_ID: 10, PORT_NAME: 'Palma', STREET_ADDRESS: 'Moll de Poniente, Estació Marítima', CITY: 'Palma', STATE: 'Balearic Islands', COUNTRY: 'Spain', POSTAL_CODE: '07015', NEAREST_AIRPORT_NAME: 'Palma de Mallorca (PMI)', NUM_PARKING_SPOTS: 500 },
]

const STATEROOM_TYPES: StateroomType[] = [
  { STATEROOM_TYPE_ID: 1, TYPE_NAME: TYPE_NAMES.INTERIOR, SIZE_SQFT: 160, NUM_BEDS: 2, NUM_BATHROOMS: 1, NUM_BALCONIES: 0 },
  { STATEROOM_TYPE_ID: 2, TYPE_NAME: TYPE_NAMES.OCEAN_VIEW, SIZE_SQFT: 185, NUM_BEDS: 2, NUM_BATHROOMS: 1, NUM_BALCONIES: 0 },
  { STATEROOM_TYPE_ID: 3, TYPE_NAME: TYPE_NAMES.BALCONY, SIZE_SQFT: 215, NUM_BEDS: 2, NUM_BATHROOMS: 1, NUM_BALCONIES: 1 },
  { STATEROOM_TYPE_ID: 4, TYPE_NAME: TYPE_NAMES.MINI_SUITE, SIZE_SQFT: 280, NUM_BEDS: 3, NUM_BATHROOMS: 1, NUM_BALCONIES: 1 },
  { STATEROOM_TYPE_ID: 5, TYPE_NAME: TYPE_NAMES.SUITE, SIZE_SQFT: 420, NUM_BEDS: 4, NUM_BATHROOMS: 1.5, NUM_BALCONIES: 1 },
  { STATEROOM_TYPE_ID: 6, TYPE_NAME: TYPE_NAMES.FAMILY_BALCONY, SIZE_SQFT: 310, NUM_BEDS: 4, NUM_BATHROOMS: 1.5, NUM_BALCONIES: 1 },
  { STATEROOM_TYPE_ID: 7, TYPE_NAME: TYPE_NAMES.ACCESSIBLE_OCEAN_VIEW, SIZE_SQFT: 240, NUM_BEDS: 2, NUM_BATHROOMS: 1, NUM_BALCONIES: 0 },
]

const ENTERTAINMENT: Entertainment[] = [
  { ENTERTAINMENT_ID: 1, ENTERTAINMENT_NAME: 'Spa thermal suite', FEE_USD: 45, MIN_AGE: 18 },
  { ENTERTAINMENT_ID: 2, ENTERTAINMENT_NAME: 'Climbing wall', FEE_USD: 0, MIN_AGE: 8 },
  { ENTERTAINMENT_ID: 3, ENTERTAINMENT_NAME: 'Theatre show', FEE_USD: 0, MIN_AGE: null },
  { ENTERTAINMENT_ID: 4, ENTERTAINMENT_NAME: 'Cooking class', FEE_USD: 30, MIN_AGE: null },
  { ENTERTAINMENT_ID: 5, ENTERTAINMENT_NAME: 'Casino night', FEE_USD: 0, MIN_AGE: 21 },
  { ENTERTAINMENT_ID: 6, ENTERTAINMENT_NAME: 'Kids club', FEE_USD: 0, MIN_AGE: null },
]

const PACKAGES: Package[] = [
  { PACKAGE_ID: 1, PACKAGE_NAME: 'Drinks classic', PACKAGE_CATEGORY: 'BEVERAGE', PRICING_UNIT: 'PER_NIGHT', PRICE_USD: 55, MIN_AGE: null },
  { PACKAGE_ID: 2, PACKAGE_NAME: 'Bar premium', PACKAGE_CATEGORY: 'BEVERAGE', PRICING_UNIT: 'PER_NIGHT', PRICE_USD: 79, MIN_AGE: 21 },
  { PACKAGE_ID: 3, PACKAGE_NAME: 'Wi-Fi trip', PACKAGE_CATEGORY: 'INTERNET', PRICING_UNIT: 'PER_TRIP', PRICE_USD: 89, MIN_AGE: null },
  { PACKAGE_ID: 4, PACKAGE_NAME: 'Wi-Fi daily', PACKAGE_CATEGORY: 'INTERNET', PRICING_UNIT: 'PER_NIGHT', PRICE_USD: 15, MIN_AGE: null },
  { PACKAGE_ID: 5, PACKAGE_NAME: 'Specialty dining 3-night', PACKAGE_CATEGORY: 'DINING', PRICING_UNIT: 'PER_TRIP', PRICE_USD: 120, MIN_AGE: null },
  { PACKAGE_ID: 6, PACKAGE_NAME: 'Dining all-access', PACKAGE_CATEGORY: 'DINING', PRICING_UNIT: 'PER_NIGHT', PRICE_USD: 45, MIN_AGE: null },
]

/** R8 ladder per type: [FORWARD, AFTER, LEFT, RIGHT] per night, and extra per guest per night. */
const PRICE_LADDER: Record<number, { prices: [number, number, number, number]; extra: number | null }> = {
  1: { prices: [120, 130, 140, 150], extra: null },
  2: { prices: [200, 215, 240, 255], extra: null },
  3: { prices: [260, 280, 300, 310], extra: 20 },
  4: { prices: [380, 400, 420, 440], extra: null },
  5: { prices: [520, 560, 600, 640], extra: 30 },
  6: { prices: [340, 360, 380, 400], extra: 15 },
  7: { prices: [210, 225, 240, 255], extra: null },
}
const LOCATION_INDEX: Record<Location, number> = { FORWARD: 0, AFTER: 1, LEFT: 2, RIGHT: 3 }

// --- Trips ----------------------------------------------------------------------------

type Stop = [portId: number, arrival: string | null, departure: string | null]
const segments = (tripId: number, stops: Stop[]): TripSegment[] =>
  stops.map(([portId, arrival, departure], i) => ({
    TRIP_ID: tripId,
    SEGMENT_SEQUENCE: i + 1,
    PORT_ID: portId,
    ARRIVAL_DATETIME: arrival,
    DEPARTURE_DATETIME: departure,
  }))

const TRIP_SEGMENTS: TripSegment[] = [
  // Mediterranean Spring 26: 12–19 Apr 2026, 7 nights, Barcelona → Civitavecchia
  ...segments(1, [
    [1, null, '2026-04-12T17:00:00'],
    [2, '2026-04-13T08:00:00', '2026-04-13T18:00:00'],
    [3, '2026-04-14T08:00:00', '2026-04-14T19:00:00'],
    [4, '2026-04-16T07:00:00', '2026-04-16T18:00:00'],
    [5, '2026-04-19T06:00:00', null],
  ]),
  // Aegean Highlights: back-to-back from Civitavecchia (same-day turnaround), 7 nights
  ...segments(2, [
    [5, null, '2026-04-19T17:00:00'],
    [9, '2026-04-21T08:00:00', '2026-04-21T17:00:00'],
    [8, '2026-04-23T08:00:00', '2026-04-23T18:00:00'],
    [7, '2026-04-24T08:00:00', '2026-04-24T20:00:00'],
    [6, '2026-04-26T07:00:00', null],
  ]),
  // Winter Sun 25 (completed): 6–13 Dec 2025
  ...segments(3, [
    [1, null, '2025-12-06T17:00:00'],
    [10, '2025-12-07T08:00:00', '2025-12-07T17:00:00'],
    [9, '2025-12-09T09:00:00', '2025-12-09T18:00:00'],
    [4, '2025-12-11T08:00:00', '2025-12-11T18:00:00'],
    [5, '2025-12-13T07:00:00', null],
  ]),
]

// --- People ---------------------------------------------------------------------------

type P = [
  first: string, last: string, dob: string, gender: Passenger['GENDER'], nationality: string,
  email: string, phone: string, street: string, city: string, state: string | null, country: string, postal: string | null,
]
const PATEL_HOME = ['14 Elm Grove', 'Leicester', null, 'United Kingdom', 'LE2 1AB'] as const
const PEOPLE: P[] = [
  // 1–5 Patel family (DESIGN.md W1; ages at 12 Apr 2026: 41, 43, 15, 4, 71)
  ['Priya', 'Patel', '1984-09-03', 'FEMALE', 'British', 'priya.patel@mail.com', '+44 7700 900123', ...PATEL_HOME],
  ['Raj', 'Patel', '1982-06-18', 'MALE', 'British', 'raj.patel@mail.com', '+44 7700 900456', ...PATEL_HOME],
  ['Anya', 'Patel', '2010-11-02', 'FEMALE', 'British', 'anya.patel@mail.com', '+44 7700 900234', ...PATEL_HOME],
  ['Mia', 'Patel', '2021-08-20', 'FEMALE', 'British', 'mia.patel@mail.com', '+44 7700 900235', ...PATEL_HOME],
  ['Kamala', 'Shah', '1954-07-30', 'FEMALE', 'British', 'k.shah@mail.com', '+44 7700 900789', ...PATEL_HOME],
  // 6–10 Garcia party (friends; Diego is 20, the rest 21+)
  ['Carlos', 'Garcia', '1991-05-14', 'MALE', 'Spanish', 'carlos.garcia@mail.es', '+34 612 345 001', 'Calle de Alcalá 112', 'Madrid', 'Madrid', 'Spain', '28009'],
  ['Lucia', 'Garcia', '1993-10-02', 'FEMALE', 'Spanish', 'lucia.garcia@mail.es', '+34 612 345 002', 'Calle de Alcalá 112', 'Madrid', 'Madrid', 'Spain', '28009'],
  ['Ana', 'Ruiz', '1996-12-21', 'FEMALE', 'Spanish', 'ana.ruiz@mail.es', '+34 612 345 003', 'Carrer de Mallorca 220', 'Barcelona', 'Catalonia', 'Spain', '08008'],
  ['Sofia', 'Navarro', '2003-08-09', 'FEMALE', 'Spanish', 'sofia.navarro@mail.es', '+34 612 345 004', 'Avenida del Puerto 45', 'Valencia', 'Valencia', 'Spain', '46023'],
  ['Diego', 'Morales', '2005-11-30', 'MALE', 'Spanish', 'diego.morales@mail.es', '+34 612 345 005', 'Calle Larios 9', 'Málaga', 'Andalusia', 'Spain', '29005'],
  // 11–12 Okafor honeymoon
  ['Chidi', 'Okafor', '1994-03-22', 'MALE', 'Nigerian', 'chidi.okafor@mail.com', '+234 803 555 0101', '5 Admiralty Way', 'Lagos', 'Lagos', 'Nigeria', '106104'],
  ['Amara', 'Okafor', '1996-07-11', 'FEMALE', 'Nigerian', 'amara.okafor@mail.com', '+234 803 555 0102', '5 Admiralty Way', 'Lagos', 'Lagos', 'Nigeria', '106104'],
  // 13–15 Lindqvist family (Nils is 13)
  ['Erik', 'Lindqvist', '1980-02-05', 'MALE', 'Swedish', 'erik.lindqvist@mail.se', '+46 70 123 4501', 'Storgatan 21', 'Stockholm', null, 'Sweden', '114 55'],
  ['Karin', 'Lindqvist', '1981-09-17', 'FEMALE', 'Swedish', 'karin.lindqvist@mail.se', '+46 70 123 4502', 'Storgatan 21', 'Stockholm', null, 'Sweden', '114 55'],
  ['Nils', 'Lindqvist', '2012-06-30', 'MALE', 'Swedish', 'nils.lindqvist@mail.se', '+46 70 123 4503', 'Storgatan 21', 'Stockholm', null, 'Sweden', '114 55'],
  // 16–18 Rossi family (Giulia is 16)
  ['Marco', 'Rossi', '1975-08-12', 'MALE', 'Italian', 'marco.rossi@mail.it', '+39 333 100 2001', 'Via Roma 18', 'Turin', 'Piedmont', 'Italy', '10121'],
  ['Elena', 'Rossi', '1977-04-30', 'FEMALE', 'Italian', 'elena.rossi@mail.it', '+39 333 100 2002', 'Via Roma 18', 'Turin', 'Piedmont', 'Italy', '10121'],
  ['Giulia', 'Rossi', '2009-10-05', 'FEMALE', 'Italian', 'giulia.rossi@mail.it', '+39 333 100 2003', 'Via Roma 18', 'Turin', 'Piedmont', 'Italy', '10121'],
  // 19 Marta Navarro (Aegean, with Sofia)
  ['Marta', 'Navarro', '2000-01-25', 'FEMALE', 'Spanish', 'marta.navarro@mail.es', '+34 612 345 006', 'Avenida del Puerto 45', 'Valencia', 'Valencia', 'Spain', '46023'],
  // 20–21 Hughes (Winter Sun 25)
  ['Tom', 'Hughes', '1968-03-03', 'MALE', 'British', 'tom.hughes@mail.co.uk', '+44 7700 900501', '3 Harbour Row', 'Bristol', null, 'United Kingdom', 'BS1 5DB'],
  ['Sarah', 'Hughes', '1970-07-07', 'FEMALE', 'British', 'sarah.hughes@mail.co.uk', '+44 7700 900502', '3 Harbour Row', 'Bristol', null, 'United Kingdom', 'BS1 5DB'],
  // 22–31 in no group
  ['Hannah', 'Becker', '1988-01-19', 'FEMALE', 'German', 'hannah.becker@mail.de', '+49 30 5550 1201', 'Torstraße 140', 'Berlin', 'Berlin', 'Germany', '10119'],
  ['Liam', "O'Connor", '1979-05-27', 'MALE', 'Irish', 'liam.oconnor@mail.ie', '+353 87 555 0142', '22 Baggot Street', 'Dublin', null, 'Ireland', 'D02 Y754'],
  ['Yuki', 'Tanaka', '1990-11-11', 'FEMALE', 'Japanese', 'yuki.tanaka@mail.jp', '+81 90 5555 0123', '2-3-1 Shibuya', 'Tokyo', 'Tokyo', 'Japan', '150-0002'],
  ['Mateo', 'Fernández', '1985-02-14', 'MALE', 'Argentine', 'mateo.fernandez@mail.ar', '+54 11 5555 0199', 'Av. Corrientes 1500', 'Buenos Aires', null, 'Argentina', 'C1042'],
  ['Olivia', 'Brown', '1992-08-30', 'FEMALE', 'American', 'olivia.brown@mail.com', '+1 (415) 555-0134', '850 Market Street', 'San Francisco', 'CA', 'United States', '94102'],
  ['Noah', 'Williams', '1983-12-03', 'MALE', 'Australian', 'noah.williams@mail.au', '+61 412 555 018', '10 George Street', 'Sydney', 'NSW', 'Australia', '2000'],
  ['Emma', 'Dubois', '1998-04-08', 'FEMALE', 'French', 'emma.dubois@mail.fr', '+33 6 55 50 12 34', '12 Rue de Rivoli', 'Paris', null, 'France', '75004'],
  ['Lukas', 'Novak', '1976-10-21', 'MALE', 'Czech', 'lukas.novak@mail.cz', '+420 601 555 012', 'Národní 25', 'Prague', null, 'Czechia', '110 00'],
  ['Aisha', 'Rahman', '2001-06-15', 'FEMALE', 'British', 'aisha.rahman@mail.co.uk', '+44 7700 900611', '48 Oxford Road', 'Manchester', null, 'United Kingdom', 'M1 5QA'],
  ['Ben', 'Cohen', '1969-09-09', 'OTHER', 'American', 'ben.cohen@mail.com', '+1 (212) 555-0177', '200 West 57th Street', 'New York', 'NY', 'United States', null],
]

const PASSENGERS: Passenger[] = PEOPLE.map(
  ([first, last, dob, gender, nationality, email, phone, street, city, state, country, postal], i) => ({
    PASSENGER_ID: i + 1,
    FIRST_NAME: first,
    LAST_NAME: last,
    DATE_OF_BIRTH: dob,
    GENDER: gender,
    NATIONALITY: nationality,
    EMAIL: email,
    PHONE: phone,
    STREET_ADDRESS: street,
    CITY: city,
    STATE: state,
    COUNTRY: country,
    POSTAL_CODE: postal,
  }),
)

// --- Groups and everything they bought ------------------------------------------------

type GroupSeed = {
  tripId: number
  name: string
  type: string | null
  /** Passenger ids; the first is the lead. */
  members: number[]
  /** cabin number → occupant passenger ids */
  cabins: Record<string, number[]>
  bookingDate: string
  /** package id → passenger ids */
  packages?: Record<number, number[]>
  reservations?: { entertainmentId: number; at: string; guests: number[] }[]
  payments?: [date: string, amount: number, method: PaymentMethod][]
}

const GROUPS: GroupSeed[] = [
  {
    tripId: 1, name: 'Patel family', type: 'FAMILY', members: [1, 2, 3, 4, 5],
    cabins: { '742': [1, 2, 4], '744': [3, 5] }, bookingDate: '2026-01-12',
    packages: { 1: [1, 2], 3: [3] },
    reservations: [
      { entertainmentId: 1, at: '2026-04-14T10:00:00', guests: [1, 2] },
      { entertainmentId: 2, at: '2026-04-15T16:00:00', guests: [2, 3, 5] },
    ],
    payments: [['2026-01-12', 1500, 'CREDIT'], ['2026-03-02', 2000, 'CREDIT']],
  },
  {
    tripId: 1, name: 'Garcia party', type: 'FRIENDS', members: [6, 7, 8, 9, 10],
    cabins: { '801': [6, 7, 8, 9], '613': [10] }, bookingDate: '2026-02-03',
    packages: { 2: [6, 7], 1: [10] },
    reservations: [{ entertainmentId: 5, at: '2026-04-16T21:00:00', guests: [6, 7, 9] }],
    payments: [['2026-02-03', 2500, 'DEBIT']],
  },
  {
    tripId: 1, name: 'Okafor honeymoon', type: 'COUPLE', members: [11, 12],
    cabins: { '925': [11, 12] }, bookingDate: '2025-11-20',
    packages: { 6: [11, 12] },
    // 925 Mini-suite right $440 × 7 = $3,080 + Dining all-access $45 × 7 × 2 = $630 → paid in full
    payments: [['2025-11-20', 2000, 'CREDIT'], ['2026-02-20', 1710, 'CREDIT']],
  },
  {
    tripId: 1, name: 'Lindqvist family', type: 'FAMILY', members: [13, 14, 15],
    cabins: { '802': [13, 14, 15] }, bookingDate: '2026-02-10',
    packages: { 3: [15] },
    reservations: [{ entertainmentId: 3, at: '2026-04-13T20:00:00', guests: [13, 14, 15] }],
    // charges $2,784.00 → $216.00 in credit
    payments: [['2026-02-10', 3000, 'DEBIT']],
  },
  {
    tripId: 1, name: 'Rossi family', type: 'FAMILY', members: [16, 17, 18],
    cabins: { '631': [16, 17], '632': [18] }, bookingDate: '2026-03-15',
    reservations: [{ entertainmentId: 4, at: '2026-04-17T15:00:00', guests: [16, 17, 18] }],
  },
  {
    tripId: 2, name: 'Navarro sisters', type: 'FRIENDS', members: [19, 9],
    cabins: { '531': [19, 9] }, bookingDate: '2026-03-01',
    payments: [['2026-03-01', 1785, 'WALLET']],
  },
  {
    tripId: 3, name: 'Hughes party', type: 'COUPLE', members: [20, 21],
    cabins: { '521': [20, 21] }, bookingDate: '2025-09-14',
    payments: [['2025-09-14', 910, 'CASH']],
  },
]

/** Which Aurora cabins each trip offers (by deck / position), and when they were priced. */
const OFFERED: Record<number, (deck: number, n: number) => boolean> = {
  1: (_deck, n) => n < 59, // most cabins; 59–60 on each deck not offered yet
  2: (deck) => deck <= 7, // partially priced
  3: (deck) => deck <= 8,
}

// --- Build ----------------------------------------------------------------------------

export function seedTables(): MockTables {
  const t: MockTables = {
    AK_SHIP: [
      { SHIP_ID: SEED.ships.AURORA, SHIP_NAME: 'Aurora' },
      { SHIP_ID: SEED.ships.MERIDIAN, SHIP_NAME: 'Meridian' },
    ],
    AK_PORT: PORTS.map((r) => ({ ...r })),
    AK_STATEROOM_TYPE: STATEROOM_TYPES.map((r) => ({ ...r })),
    AK_ENTERTAINMENT: ENTERTAINMENT.map((r) => ({ ...r })),
    AK_PACKAGE: PACKAGES.map((r) => ({ ...r })),
    AK_STATEROOM: [],
    AK_ENTERTAINMENT_UNIT: [],
    AK_RESTAURANT: [],
    AK_PASSENGER: PASSENGERS.map((r) => ({ ...r })),
    AK_USER_ACCOUNT: [],
    AK_STAFF_ACCOUNT: [],
    AK_PASSENGER_ACCOUNT: [],
    AK_TRIP: [
      { TRIP_ID: SEED.trips.SPRING_26, SHIP_ID: SEED.ships.AURORA, TRIP_NAME: 'Mediterranean Spring 26' },
      { TRIP_ID: SEED.trips.AEGEAN, SHIP_ID: SEED.ships.AURORA, TRIP_NAME: 'Aegean Highlights' },
      { TRIP_ID: SEED.trips.WINTER_SUN_25, SHIP_ID: SEED.ships.AURORA, TRIP_NAME: 'Winter Sun 25' },
    ],
    AK_TRIP_SEGMENT: TRIP_SEGMENTS.map((r) => ({ ...r })),
    AK_GUEST_GROUP: [],
    AK_GROUP_MEMBER: [],
    AK_TRIP_STATEROOM: [],
    AK_STATEROOM_BOOKING: [],
    AK_CABIN_OCCUPANCY: [],
    AK_PASSENGER_PACKAGE: [],
    AK_ENT_RESERVATION: [],
    AK_ENT_RESERVATION_GUEST: [],
    AK_PAYMENT: [],
  }

  // Both ships from the default layout (Meridian has no trips, so it stays editable).
  const layout = defaultLayout({ stateroomTypes: t.AK_STATEROOM_TYPE, entertainment: t.AK_ENTERTAINMENT })
  let stateroomId = 0
  let restaurantId = 0
  for (const ship of t.AK_SHIP) {
    for (const c of layout.cabins) {
      t.AK_STATEROOM.push({
        STATEROOM_ID: ++stateroomId,
        SHIP_ID: ship.SHIP_ID,
        STATEROOM_TYPE_ID: c.stateroomTypeId,
        LOCATION: c.location,
        DECK_NUMBER: c.deckNumber,
        CABIN_NUMBER: c.cabinNumber,
      })
    }
    const seqByEnt = new Map<number, number>()
    for (const u of layout.entertainmentUnits) {
      const seq = (seqByEnt.get(u.entertainmentId) ?? 0) + 1
      seqByEnt.set(u.entertainmentId, seq)
      t.AK_ENTERTAINMENT_UNIT.push({
        SHIP_ID: ship.SHIP_ID,
        ENTERTAINMENT_ID: u.entertainmentId,
        UNIT_SEQ: seq,
        FLOOR_NUMBER: u.floorNumber,
      })
    }
    for (const r of layout.restaurants) {
      t.AK_RESTAURANT.push({
        RESTAURANT_ID: ++restaurantId,
        SHIP_ID: ship.SHIP_ID,
        RESTAURANT_NAME: r.restaurantName,
        CATEGORY: r.category,
        CUISINE: r.cuisine,
        FLOOR_NUMBER: r.floorNumber,
        OPEN_TIME: r.openTime,
        CLOSE_TIME: r.closeTime,
        SERVES_DESC: r.servesDesc,
      })
    }
  }

  // Price lists (Aurora only).
  const aurora = t.AK_STATEROOM.filter((s) => s.SHIP_ID === SEED.ships.AURORA)
  const tripStaterooms: TripStateroom[] = []
  for (const trip of t.AK_TRIP) {
    const offered = OFFERED[trip.TRIP_ID]
    if (!offered) continue
    for (const s of aurora) {
      const n = Number(s.CABIN_NUMBER.slice(-2))
      if (!offered(s.DECK_NUMBER, n)) continue
      const ladder = PRICE_LADDER[s.STATEROOM_TYPE_ID]
      if (!ladder) throw new Error(`No price ladder for type ${s.STATEROOM_TYPE_ID}`)
      tripStaterooms.push({
        TRIP_ID: trip.TRIP_ID,
        STATEROOM_ID: s.STATEROOM_ID,
        PRICE_PER_NIGHT_USD: ladder.prices[LOCATION_INDEX[s.LOCATION]]!,
        EXTRA_PRICE_PER_PAX_NIGHT: ladder.extra,
      })
    }
  }
  t.AK_TRIP_STATEROOM = tripStaterooms

  // Groups.
  const cabinId = (cabinNumber: string) => {
    const s = aurora.find((c) => c.CABIN_NUMBER === cabinNumber)
    if (!s) throw new Error(`Seed cabin ${cabinNumber} not on Aurora`)
    return s.STATEROOM_ID
  }
  const groups: GuestGroup[] = []
  const members: GroupMember[] = []
  const bookings: StateroomBooking[] = []
  const occupancy: CabinOccupancy[] = []
  const passengerPackages: PassengerPackage[] = []
  const reservations: EntReservation[] = []
  const guests: EntReservationGuest[] = []
  const payments: Payment[] = []
  GROUPS.forEach((g, gi) => {
    const groupId = gi + 1
    groups.push({ GROUP_ID: groupId, TRIP_ID: g.tripId, GROUP_NAME: g.name, GROUP_TYPE: g.type })
    g.members.forEach((pid, i) => members.push({ GROUP_ID: groupId, PASSENGER_ID: pid, IS_LEAD: i === 0 ? 'T' : 'F' }))
    for (const [cabinNumber, occupants] of Object.entries(g.cabins)) {
      const sid = cabinId(cabinNumber)
      bookings.push({ TRIP_ID: g.tripId, STATEROOM_ID: sid, GROUP_ID: groupId, BOOKING_DATE: g.bookingDate })
      for (const pid of occupants) occupancy.push({ TRIP_ID: g.tripId, STATEROOM_ID: sid, PASSENGER_ID: pid })
    }
    for (const [packageId, pids] of Object.entries(g.packages ?? {})) {
      for (const pid of pids) {
        passengerPackages.push({ PASSENGER_ID: pid, TRIP_ID: g.tripId, PACKAGE_ID: Number(packageId), PURCHASE_DATE: g.bookingDate })
      }
    }
    for (const r of g.reservations ?? []) {
      const reservationId = reservations.length + 1
      reservations.push({ RESERVATION_ID: reservationId, GROUP_ID: groupId, ENTERTAINMENT_ID: r.entertainmentId, RESERVATION_DATETIME: r.at })
      for (const pid of r.guests) guests.push({ RESERVATION_ID: reservationId, PASSENGER_ID: pid })
    }
    for (const [date, amount, method] of g.payments ?? []) {
      payments.push({ PAYMENT_ID: payments.length + 1, GROUP_ID: groupId, PAYMENT_DATE: date, AMOUNT_USD: amount, PAYMENT_METHOD: method })
    }
  })
  Object.assign(t, {
    AK_GUEST_GROUP: groups,
    AK_GROUP_MEMBER: members,
    AK_STATEROOM_BOOKING: bookings,
    AK_CABIN_OCCUPANCY: occupancy,
    AK_PASSENGER_PACKAGE: passengerPackages,
    AK_ENT_RESERVATION: reservations,
    AK_ENT_RESERVATION_GUEST: guests,
    AK_PAYMENT: payments,
  })

  // Accounts.
  const account = (
    id: number, username: string, password: string, type: UserAccount['ACCOUNT_TYPE'],
    opts: { active?: boolean; mustChange?: boolean; createdBy: number | null; created: string },
  ): UserAccount => ({
    ACCOUNT_ID: id,
    USERNAME: username,
    PASSWORD_HASH: hash(password),
    IS_ACTIVE: opts.active === false ? 'F' : 'T',
    MUST_CHANGE_PASSWORD: opts.mustChange ? 'T' : 'F',
    CREATED_DATE: opts.created,
    CREATED_BY: opts.createdBy,
    ACCOUNT_TYPE: type,
  })
  const A = SEED.accounts
  const priya = PASSENGERS[SEED.passengers.PRIYA - 1]!
  const chidi = PASSENGERS[SEED.passengers.CHIDI - 1]!
  t.AK_USER_ACCOUNT = [
    account(A.ADMIN, 'admin', DEV_PASSWORDS.admin, 'STAFF', { createdBy: null, created: '2025-06-01T09:00:00' }),
    account(A.PLANNER, 'planner', DEV_PASSWORDS.planner, 'STAFF', { createdBy: A.ADMIN, created: '2025-06-02T09:30:00' }),
    account(A.DESK, 'desk', DEV_PASSWORDS.desk, 'STAFF', { createdBy: A.ADMIN, created: '2025-06-02T10:00:00' }),
    account(A.FORMER, 'former', DEV_PASSWORDS.former, 'STAFF', { active: false, createdBy: A.ADMIN, created: '2025-06-03T11:00:00' }),
    account(A.PRIYA, priya.EMAIL, defaultPassengerPassword(priya.DATE_OF_BIRTH), 'PASSENGER', { mustChange: true, createdBy: A.DESK, created: '2026-01-12T14:20:00' }),
    account(A.CHIDI, chidi.EMAIL, DEV_PASSWORDS.chidi, 'PASSENGER', { createdBy: A.DESK, created: '2025-11-20T10:05:00' }),
  ]
  t.AK_STAFF_ACCOUNT = [
    { ACCOUNT_ID: A.ADMIN, FIRST_NAME: 'Alex', LAST_NAME: 'Morgan', PERMISSION_LEVEL: 'ADMIN' },
    { ACCOUNT_ID: A.PLANNER, FIRST_NAME: 'Jordan', LAST_NAME: 'Lee', PERMISSION_LEVEL: 'TRIPS_AND_BOOKINGS' },
    { ACCOUNT_ID: A.DESK, FIRST_NAME: 'Sam', LAST_NAME: 'Rivera', PERMISSION_LEVEL: 'BOOKINGS_ONLY' },
    { ACCOUNT_ID: A.FORMER, FIRST_NAME: 'Chris', LAST_NAME: 'Doyle', PERMISSION_LEVEL: 'BOOKINGS_ONLY' },
  ]
  t.AK_PASSENGER_ACCOUNT = [
    { ACCOUNT_ID: A.PRIYA, PASSENGER_ID: priya.PASSENGER_ID },
    { ACCOUNT_ID: A.CHIDI, PASSENGER_ID: chidi.PASSENGER_ID },
  ]

  return t
}
