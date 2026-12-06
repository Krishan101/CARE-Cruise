import bcrypt from 'bcryptjs'
import { describe, expect, it } from 'vitest'
import {
  ageOn,
  cabinBelongsToTripShip,
  cabinCapacityCheck,
  defaultPassengerPassword,
  entertainmentEligibility,
  findOtherGroupOnTrip,
  groupStatement,
  isGroupMember,
  locationPriceOrderOk,
  packageEligibility,
  tripStartDate,
  tripSummary,
  tripsOverlap,
  validateSegments,
} from '@care/shared/rules'
import {
  ACCOUNT_TYPES,
  EMAIL_PATTERN,
  GENDERS,
  LOCATIONS,
  MAX_LEN,
  PACKAGE_CATEGORIES,
  PAYMENT_METHODS,
  PERMISSION_LEVELS,
  PHONE_PATTERN,
  PRICING_UNITS,
  RESTAURANT_CATEGORIES,
  TF_VALUES,
  USERNAME_MIN_LEN,
  type TableName,
} from '@care/shared/schema'
import { defaultLayoutSchema } from '@care/shared/api'
import { createDataContext, createMockDb } from '../index.ts'
import { defaultLayout } from '../default-layout.ts'
import { DEV_PASSWORDS, SEED, seedTables } from './seed.ts'

const t = seedTables()
const by = <T, K>(rows: readonly T[], key: (r: T) => K) => new Set(rows.map(key))
const unique = <T>(rows: readonly T[], key: (r: T) => string | number) => new Set(rows.map(key)).size === rows.length

const ids = {
  ship: by(t.AK_SHIP, (r) => r.SHIP_ID),
  port: by(t.AK_PORT, (r) => r.PORT_ID),
  type: by(t.AK_STATEROOM_TYPE, (r) => r.STATEROOM_TYPE_ID),
  ent: by(t.AK_ENTERTAINMENT, (r) => r.ENTERTAINMENT_ID),
  pkg: by(t.AK_PACKAGE, (r) => r.PACKAGE_ID),
  room: by(t.AK_STATEROOM, (r) => r.STATEROOM_ID),
  pax: by(t.AK_PASSENGER, (r) => r.PASSENGER_ID),
  acct: by(t.AK_USER_ACCOUNT, (r) => r.ACCOUNT_ID),
  trip: by(t.AK_TRIP, (r) => r.TRIP_ID),
  group: by(t.AK_GUEST_GROUP, (r) => r.GROUP_ID),
  res: by(t.AK_ENT_RESERVATION, (r) => r.RESERVATION_ID),
  tripRoom: by(t.AK_TRIP_STATEROOM, (r) => `${r.TRIP_ID}:${r.STATEROOM_ID}`),
  booking: by(t.AK_STATEROOM_BOOKING, (r) => `${r.TRIP_ID}:${r.STATEROOM_ID}`),
}
const pax = (id: number) => t.AK_PASSENGER.find((p) => p.PASSENGER_ID === id)!
const tripStart = (tripId: number) =>
  tripStartDate(tripSummary(t.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID === tripId)))!
const groupOf = (groupId: number) => t.AK_GUEST_GROUP.find((g) => g.GROUP_ID === groupId)!
const money = (n: number) => n >= 0 && Math.abs(Math.round(n * 100) - n * 100) < 1e-6
const time = /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/
const date = /^\d{4}-\d{2}-\d{2}$/
const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/

describe('seed: shape', () => {
  it('covers all 23 AK_ tables', () => {
    expect(Object.keys(t)).toHaveLength(23)
  })

  it('primary keys are unique', () => {
    const pk: Partial<Record<TableName, (r: never) => string | number>> = {
      AK_SHIP: (r: { SHIP_ID: number }) => r.SHIP_ID,
      AK_ENTERTAINMENT_UNIT: (r: { SHIP_ID: number; ENTERTAINMENT_ID: number; UNIT_SEQ: number }) => `${r.SHIP_ID}:${r.ENTERTAINMENT_ID}:${r.UNIT_SEQ}`,
      AK_TRIP_SEGMENT: (r: { TRIP_ID: number; SEGMENT_SEQUENCE: number }) => `${r.TRIP_ID}:${r.SEGMENT_SEQUENCE}`,
      AK_GROUP_MEMBER: (r: { GROUP_ID: number; PASSENGER_ID: number }) => `${r.GROUP_ID}:${r.PASSENGER_ID}`,
      AK_CABIN_OCCUPANCY: (r: { TRIP_ID: number; STATEROOM_ID: number; PASSENGER_ID: number }) => `${r.TRIP_ID}:${r.STATEROOM_ID}:${r.PASSENGER_ID}`,
      AK_PASSENGER_PACKAGE: (r: { PASSENGER_ID: number; TRIP_ID: number; PACKAGE_ID: number }) => `${r.PASSENGER_ID}:${r.TRIP_ID}:${r.PACKAGE_ID}`,
      AK_ENT_RESERVATION_GUEST: (r: { RESERVATION_ID: number; PASSENGER_ID: number }) => `${r.RESERVATION_ID}:${r.PASSENGER_ID}`,
    }
    for (const [table, key] of Object.entries(pk)) expect(unique(t[table as TableName] as never[], key), table).toBe(true)
    expect(ids.port.size).toBe(t.AK_PORT.length)
    expect(ids.room.size).toBe(t.AK_STATEROOM.length)
    expect(ids.pax.size).toBe(t.AK_PASSENGER.length)
    expect(ids.acct.size).toBe(t.AK_USER_ACCOUNT.length)
    expect(ids.tripRoom.size).toBe(t.AK_TRIP_STATEROOM.length)
    expect(ids.booking.size).toBe(t.AK_STATEROOM_BOOKING.length)
    expect(unique(t.AK_STAFF_ACCOUNT, (r) => r.ACCOUNT_ID)).toBe(true)
    expect(unique(t.AK_PASSENGER_ACCOUNT, (r) => r.ACCOUNT_ID)).toBe(true)
  })

  it('has the scenario the docs describe', () => {
    expect(t.AK_PORT).toHaveLength(10)
    expect(t.AK_STATEROOM_TYPE).toHaveLength(7)
    expect(t.AK_TRIP.map((r) => r.TRIP_NAME)).toEqual(['Mediterranean Spring 26', 'Aegean Highlights', 'Winter Sun 25'])
    expect(t.AK_TRIP.every((r) => r.SHIP_ID === SEED.ships.AURORA)).toBe(true)
    expect(t.AK_RESTAURANT.filter((r) => r.SHIP_ID === SEED.ships.MERIDIAN)).toHaveLength(9)
    expect(t.AK_GUEST_GROUP.some((g) => g.GROUP_NAME === 'Garcia party')).toBe(true)
  })
})

describe('seed: foreign keys', () => {
  it('every FK resolves', () => {
    for (const r of t.AK_STATEROOM) expect(ids.ship.has(r.SHIP_ID) && ids.type.has(r.STATEROOM_TYPE_ID)).toBe(true)
    for (const r of t.AK_ENTERTAINMENT_UNIT) expect(ids.ship.has(r.SHIP_ID) && ids.ent.has(r.ENTERTAINMENT_ID)).toBe(true)
    for (const r of t.AK_RESTAURANT) expect(ids.ship.has(r.SHIP_ID)).toBe(true)
    for (const r of t.AK_USER_ACCOUNT) expect(r.CREATED_BY === null || ids.acct.has(r.CREATED_BY)).toBe(true)
    for (const r of t.AK_STAFF_ACCOUNT) expect(ids.acct.has(r.ACCOUNT_ID)).toBe(true)
    for (const r of t.AK_PASSENGER_ACCOUNT) expect(ids.acct.has(r.ACCOUNT_ID) && ids.pax.has(r.PASSENGER_ID)).toBe(true)
    for (const r of t.AK_TRIP) expect(ids.ship.has(r.SHIP_ID)).toBe(true)
    for (const r of t.AK_TRIP_SEGMENT) expect(ids.trip.has(r.TRIP_ID) && ids.port.has(r.PORT_ID)).toBe(true)
    for (const r of t.AK_GUEST_GROUP) expect(ids.trip.has(r.TRIP_ID)).toBe(true)
    for (const r of t.AK_GROUP_MEMBER) expect(ids.group.has(r.GROUP_ID) && ids.pax.has(r.PASSENGER_ID)).toBe(true)
    for (const r of t.AK_TRIP_STATEROOM) expect(ids.trip.has(r.TRIP_ID) && ids.room.has(r.STATEROOM_ID)).toBe(true)
    for (const r of t.AK_STATEROOM_BOOKING) {
      expect(ids.tripRoom.has(`${r.TRIP_ID}:${r.STATEROOM_ID}`) && ids.group.has(r.GROUP_ID)).toBe(true)
    }
    for (const r of t.AK_CABIN_OCCUPANCY) {
      expect(ids.booking.has(`${r.TRIP_ID}:${r.STATEROOM_ID}`) && ids.pax.has(r.PASSENGER_ID)).toBe(true)
    }
    for (const r of t.AK_PASSENGER_PACKAGE) {
      expect(ids.pax.has(r.PASSENGER_ID) && ids.trip.has(r.TRIP_ID) && ids.pkg.has(r.PACKAGE_ID)).toBe(true)
    }
    for (const r of t.AK_ENT_RESERVATION) expect(ids.group.has(r.GROUP_ID) && ids.ent.has(r.ENTERTAINMENT_ID)).toBe(true)
    for (const r of t.AK_ENT_RESERVATION_GUEST) expect(ids.res.has(r.RESERVATION_ID) && ids.pax.has(r.PASSENGER_ID)).toBe(true)
    for (const r of t.AK_PAYMENT) expect(ids.group.has(r.GROUP_ID)).toBe(true)
  })

  it('account subtypes match ACCOUNT_TYPE (R10) and the first admin has no creator', () => {
    for (const a of t.AK_USER_ACCOUNT) {
      const staff = t.AK_STAFF_ACCOUNT.some((s) => s.ACCOUNT_ID === a.ACCOUNT_ID)
      const passenger = t.AK_PASSENGER_ACCOUNT.some((p) => p.ACCOUNT_ID === a.ACCOUNT_ID)
      expect([staff, passenger]).toEqual([a.ACCOUNT_TYPE === 'STAFF', a.ACCOUNT_TYPE === 'PASSENGER'])
    }
    expect(t.AK_USER_ACCOUNT[0]).toMatchObject({ USERNAME: 'admin', CREATED_BY: null })
    expect(t.AK_USER_ACCOUNT.filter((a) => a.CREATED_BY === null)).toHaveLength(1)
  })
})

describe('seed: CHECK constraints', () => {
  const len = (key: keyof typeof MAX_LEN, v: string | null) => v === null || v.length <= MAX_LEN[key]

  it('catalogs', () => {
    for (const p of t.AK_PORT) {
      expect(p.NUM_PARKING_SPOTS >= 0 && Number.isInteger(p.NUM_PARKING_SPOTS)).toBe(true)
      expect(len('AK_PORT.POSTAL_CODE', p.POSTAL_CODE) && len('AK_PORT.STREET_ADDRESS', p.STREET_ADDRESS)).toBe(true)
    }
    for (const s of t.AK_STATEROOM_TYPE) {
      expect(s.SIZE_SQFT > 0 && s.NUM_BEDS > 0 && s.NUM_BATHROOMS > 0 && s.NUM_BALCONIES >= 0).toBe(true)
      expect(Number.isInteger(s.NUM_BATHROOMS * 10)).toBe(true)
    }
    for (const e of t.AK_ENTERTAINMENT) expect(money(e.FEE_USD) && (e.MIN_AGE === null || e.MIN_AGE >= 0)).toBe(true)
    for (const p of t.AK_PACKAGE) {
      expect(PACKAGE_CATEGORIES).toContain(p.PACKAGE_CATEGORY)
      expect(PRICING_UNITS).toContain(p.PRICING_UNIT)
      expect(money(p.PRICE_USD) && (p.MIN_AGE === null || p.MIN_AGE >= 0)).toBe(true)
    }
  })

  it('ship structure', () => {
    for (const s of t.AK_STATEROOM) {
      expect(LOCATIONS).toContain(s.LOCATION)
      expect(s.DECK_NUMBER).toBeGreaterThan(0)
      expect(len('AK_STATEROOM.CABIN_NUMBER', s.CABIN_NUMBER)).toBe(true)
    }
    expect(unique(t.AK_STATEROOM, (s) => `${s.SHIP_ID}:${s.CABIN_NUMBER}`)).toBe(true)
    for (const u of t.AK_ENTERTAINMENT_UNIT) expect(u.FLOOR_NUMBER).toBeGreaterThan(0)
    for (const r of t.AK_RESTAURANT) {
      expect(RESTAURANT_CATEGORIES).toContain(r.CATEGORY)
      expect(r.FLOOR_NUMBER).toBeGreaterThan(0)
      expect(r.OPEN_TIME).toMatch(time)
      expect(r.CLOSE_TIME).toMatch(time)
      expect(r.CUISINE === null || r.CATEGORY === 'SPECIALTY').toBe(true)
    }
  })

  it('the default layout is valid against the API schema and has 9 venues incl. a 24h one', () => {
    const layout = defaultLayoutSchema.parse(defaultLayout({ stateroomTypes: t.AK_STATEROOM_TYPE, entertainment: t.AK_ENTERTAINMENT }))
    expect(layout.restaurants).toHaveLength(9)
    expect(layout.restaurants.filter((r) => r.category === 'SPECIALTY').map((r) => r.cuisine)).toEqual(['Italian', 'Mexican', 'La-carte', 'Japanese', 'Chinese'])
    expect(layout.restaurants.some((r) => r.openTime === '00:00:00' && r.closeTime === '23:59:59')).toBe(true)
    expect(new Set(layout.cabins.map((c) => c.stateroomTypeId)).size).toBe(7)
    expect(new Set(layout.cabins.map((c) => c.location)).size).toBe(4)
    expect(new Set(layout.cabins.map((c) => c.deckNumber))).toEqual(new Set([5, 6, 7, 8, 9, 10]))
  })

  it('people and accounts', () => {
    for (const p of t.AK_PASSENGER) {
      expect(GENDERS).toContain(p.GENDER)
      expect(p.EMAIL).toMatch(EMAIL_PATTERN)
      expect(p.PHONE).toMatch(PHONE_PATTERN)
      expect(p.DATE_OF_BIRTH).toMatch(date)
      expect(len('AK_PASSENGER.EMAIL', p.EMAIL) && len('AK_PASSENGER.PHONE', p.PHONE) && len('AK_PASSENGER.POSTAL_CODE', p.POSTAL_CODE)).toBe(true)
    }
    expect(unique(t.AK_PASSENGER, (p) => p.EMAIL.toLowerCase())).toBe(true)
    expect(unique(t.AK_PASSENGER, (p) => p.PHONE)).toBe(true)
    for (const a of t.AK_USER_ACCOUNT) {
      expect(a.USERNAME.length).toBeGreaterThanOrEqual(USERNAME_MIN_LEN)
      expect(TF_VALUES).toContain(a.IS_ACTIVE)
      expect(TF_VALUES).toContain(a.MUST_CHANGE_PASSWORD)
      expect(ACCOUNT_TYPES).toContain(a.ACCOUNT_TYPE)
      expect(a.PASSWORD_HASH).toMatch(/^\$2[aby]\$/)
    }
    expect(unique(t.AK_USER_ACCOUNT, (a) => a.USERNAME.toLowerCase())).toBe(true)
    expect(unique(t.AK_PASSENGER_ACCOUNT, (a) => a.PASSENGER_ID)).toBe(true)
    for (const s of t.AK_STAFF_ACCOUNT) expect(PERMISSION_LEVELS).toContain(s.PERMISSION_LEVEL)
    // passenger account username = the passenger's email
    for (const pa of t.AK_PASSENGER_ACCOUNT) {
      const a = t.AK_USER_ACCOUNT.find((x) => x.ACCOUNT_ID === pa.ACCOUNT_ID)!
      expect(a.USERNAME).toBe(pax(pa.PASSENGER_ID).EMAIL)
    }
  })

  it('trips, money and dates', () => {
    for (const s of t.AK_TRIP_SEGMENT) {
      for (const v of [s.ARRIVAL_DATETIME, s.DEPARTURE_DATETIME]) if (v !== null) expect(v).toMatch(dateTime)
      if (s.ARRIVAL_DATETIME && s.DEPARTURE_DATETIME) expect(s.DEPARTURE_DATETIME > s.ARRIVAL_DATETIME).toBe(true)
    }
    for (const trip of t.AK_TRIP) expect(validateSegments(t.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID === trip.TRIP_ID))).toEqual([])
    for (const p of t.AK_TRIP_STATEROOM) {
      expect(money(p.PRICE_PER_NIGHT_USD)).toBe(true)
      expect(p.EXTRA_PRICE_PER_PAX_NIGHT === null || money(p.EXTRA_PRICE_PER_PAX_NIGHT)).toBe(true)
    }
    for (const p of t.AK_PAYMENT) {
      expect(p.AMOUNT_USD > 0 && money(p.AMOUNT_USD)).toBe(true)
      expect(PAYMENT_METHODS).toContain(p.PAYMENT_METHOD)
      expect(p.PAYMENT_DATE).toMatch(date)
    }
    for (const g of t.AK_GROUP_MEMBER) expect(TF_VALUES).toContain(g.IS_LEAD)
    for (const r of t.AK_ENT_RESERVATION) if (r.RESERVATION_DATETIME) expect(r.RESERVATION_DATETIME).toMatch(dateTime)
  })
})

describe('seed: business rules', () => {
  it('every group has exactly one lead', () => {
    for (const g of t.AK_GUEST_GROUP) {
      expect(t.AK_GROUP_MEMBER.filter((m) => m.GROUP_ID === g.GROUP_ID && m.IS_LEAD === 'T'), g.GROUP_NAME).toHaveLength(1)
    }
  })

  it('R1: one group per passenger per trip (and one passenger sails two trips)', () => {
    const memberships = t.AK_GROUP_MEMBER.map((m) => ({ ...m, TRIP_ID: groupOf(m.GROUP_ID).TRIP_ID }))
    for (const m of memberships) expect(findOtherGroupOnTrip(m.PASSENGER_ID, m.TRIP_ID, memberships, m.GROUP_ID)).toBeUndefined()
    const sofia = memberships.filter((m) => m.PASSENGER_ID === SEED.passengers.SOFIA_NAVARRO)
    expect(new Set(sofia.map((m) => m.TRIP_ID)).size).toBe(2)
  })

  it('R2: occupants aged 5+ fit the beds; R7: occupants are group members; one cabin per passenger per trip', () => {
    for (const b of t.AK_STATEROOM_BOOKING) {
      const room = t.AK_STATEROOM.find((s) => s.STATEROOM_ID === b.STATEROOM_ID)!
      const type = t.AK_STATEROOM_TYPE.find((x) => x.STATEROOM_TYPE_ID === room.STATEROOM_TYPE_ID)!
      const occ = t.AK_CABIN_OCCUPANCY.filter((o) => o.TRIP_ID === b.TRIP_ID && o.STATEROOM_ID === b.STATEROOM_ID)
      expect(cabinCapacityCheck(type.NUM_BEDS, occ.map((o) => pax(o.PASSENGER_ID)), tripStart(b.TRIP_ID)).ok, room.CABIN_NUMBER).toBe(true)
      const members = t.AK_GROUP_MEMBER.filter((m) => m.GROUP_ID === b.GROUP_ID)
      for (const o of occ) expect(isGroupMember(o.PASSENGER_ID, members)).toBe(true)
    }
    expect(unique(t.AK_CABIN_OCCUPANCY, (o) => `${o.TRIP_ID}:${o.PASSENGER_ID}`)).toBe(true)
  })

  it('R3: trips on the same ship do not overlap (back-to-back allowed)', () => {
    const spans = t.AK_TRIP.map((trip) => {
      const s = tripSummary(t.AK_TRIP_SEGMENT.filter((x) => x.TRIP_ID === trip.TRIP_ID))
      return { trip, startDateTime: s.startDateTime!, endDateTime: s.endDateTime!, nights: s.nights }
    })
    for (const a of spans) for (const b of spans) {
      if (a.trip.TRIP_ID < b.trip.TRIP_ID && a.trip.SHIP_ID === b.trip.SHIP_ID) expect(tripsOverlap(a, b)).toBe(false)
    }
    const [spring, aegean] = spans
    expect(spring).toMatchObject({ startDateTime: '2026-04-12T17:00:00', endDateTime: '2026-04-19T06:00:00', nights: 7 })
    expect(aegean?.startDateTime).toBe('2026-04-19T17:00:00')
  })

  it('R4: priced cabins are on the trip ship; Meridian has no trips (unlocked)', () => {
    for (const p of t.AK_TRIP_STATEROOM) {
      const trip = t.AK_TRIP.find((x) => x.TRIP_ID === p.TRIP_ID)!
      expect(cabinBelongsToTripShip(t.AK_STATEROOM.find((s) => s.STATEROOM_ID === p.STATEROOM_ID)!, trip)).toBe(true)
    }
    expect(t.AK_TRIP.some((x) => x.SHIP_ID === SEED.ships.MERIDIAN)).toBe(false)
  })

  it('R6: package buyers meet age rules; entertainment guests meet MIN_AGE and are members', () => {
    for (const pp of t.AK_PASSENGER_PACKAGE) {
      const pkg = t.AK_PACKAGE.find((p) => p.PACKAGE_ID === pp.PACKAGE_ID)!
      expect(packageEligibility(pkg, pax(pp.PASSENGER_ID).DATE_OF_BIRTH, tripStart(pp.TRIP_ID)).ok).toBe(true)
    }
    for (const g of t.AK_ENT_RESERVATION_GUEST) {
      const r = t.AK_ENT_RESERVATION.find((x) => x.RESERVATION_ID === g.RESERVATION_ID)!
      const ent = t.AK_ENTERTAINMENT.find((e) => e.ENTERTAINMENT_ID === r.ENTERTAINMENT_ID)!
      expect(entertainmentEligibility(ent, pax(g.PASSENGER_ID).DATE_OF_BIRTH, r.RESERVATION_DATETIME!).ok).toBe(true)
      expect(isGroupMember(g.PASSENGER_ID, t.AK_GROUP_MEMBER.filter((m) => m.GROUP_ID === r.GROUP_ID))).toBe(true)
    }
  })

  it('R8: prices rise FORWARD < AFTER < LEFT < RIGHT within each type on each trip', () => {
    for (const trip of t.AK_TRIP) {
      const prices = t.AK_TRIP_STATEROOM.filter((p) => p.TRIP_ID === trip.TRIP_ID).map((p) => {
        const room = t.AK_STATEROOM.find((s) => s.STATEROOM_ID === p.STATEROOM_ID)!
        return { stateroomTypeId: room.STATEROOM_TYPE_ID, location: room.LOCATION, price: p.PRICE_PER_NIGHT_USD }
      })
      expect(prices.length, trip.TRIP_NAME).toBeGreaterThan(0)
      expect(locationPriceOrderOk(prices).ok, trip.TRIP_NAME).toBe(true)
    }
  })

  it('Patel family matches DESIGN.md W1 (ages, cabins, balance $1,579.00 owing)', async () => {
    const start = tripStart(SEED.trips.SPRING_26)
    const members = t.AK_GROUP_MEMBER.filter((m) => m.GROUP_ID === SEED.groups.PATEL)
    expect(members.map((m) => `${pax(m.PASSENGER_ID).FIRST_NAME} ${ageOn(pax(m.PASSENGER_ID).DATE_OF_BIRTH, start)}`)).toEqual([
      'Priya 41', 'Raj 43', 'Anya 15', 'Mia 4', 'Kamala 71',
    ])
    const input = await createDataContext(createMockDb()).repos.statements.inputFor(SEED.groups.PATEL)
    const s = groupStatement(input!)
    expect(s.lines.map((l) => [l.cabinNumber ?? l.label, l.working, l.amount])).toEqual([
      ['742', '$310.00 × 7 nights', 2170],
      ['742', '$20.00 × 2 guests × 7 nights', 280],
      ['744', '$240.00 × 7 nights', 1680],
      ['Drinks classic', '$55.00 × 7 nights × 2 guests', 770],
      ['Wi-Fi trip', '$89.00 × 1 guest', 89],
      ['Spa thermal suite', '$45.00 × 2 guests', 90],
      ['Climbing wall', '$0.00 × 3 guests', 0],
    ])
    expect(s).toMatchObject({ charges: 5079, payments: 3500, balance: 1579, status: 'OWING' })
  })

  it('other groups cover paid, credit and owing', async () => {
    const repos = createDataContext(createMockDb()).repos
    const status = async (g: number) => groupStatement((await repos.statements.inputFor(g))!).status
    expect(await status(SEED.groups.OKAFOR)).toBe('PAID')
    expect(await status(SEED.groups.LINDQVIST)).toBe('CREDIT')
    expect(await status(SEED.groups.GARCIA)).toBe('OWING')
    expect(await status(SEED.groups.NAVARRO)).toBe('PAID')
    expect(await status(SEED.groups.HUGHES)).toBe('PAID')
  })

  it('dev credentials work against the stored hashes', () => {
    const hashOf = (u: string) => t.AK_USER_ACCOUNT.find((a) => a.USERNAME === u)!.PASSWORD_HASH
    expect(bcrypt.compareSync(DEV_PASSWORDS.admin, hashOf('admin'))).toBe(true)
    const priya = pax(SEED.passengers.PRIYA)
    expect(bcrypt.compareSync(defaultPassengerPassword(priya.DATE_OF_BIRTH), hashOf(priya.EMAIL))).toBe(true)
    expect(t.AK_USER_ACCOUNT.find((a) => a.USERNAME === priya.EMAIL)?.MUST_CHANGE_PASSWORD).toBe('T')
  })
})
