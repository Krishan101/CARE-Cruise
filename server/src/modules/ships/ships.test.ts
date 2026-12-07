import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../app.ts'
import { createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS, SEED } from '../../data/mock/seed.ts'
import { findDuplicateCabins } from './routes.ts'

const AURORA = SEED.ships.AURORA // has trips: locked
const MERIDIAN = SEED.ships.MERIDIAN // no trips: editable

async function signIn(username: keyof typeof DEV_PASSWORDS, db = createMockDb()) {
  const agent = request.agent(createApp({ db }))
  const res = await agent.post('/api/auth/login').send({ username, password: DEV_PASSWORDS[username] })
  expect(res.status).toBe(200)
  return { agent, db }
}

const anyTypeId = (db: ReturnType<typeof createMockDb>) => db.store.tables.AK_STATEROOM_TYPE[0]!.STATEROOM_TYPE_ID
const anyEntId = (db: ReturnType<typeof createMockDb>) => db.store.tables.AK_ENTERTAINMENT[0]!.ENTERTAINMENT_ID

const restaurant = {
  restaurantName: 'Harbour Grill',
  category: 'SPECIALTY',
  cuisine: 'Steak',
  floorNumber: 5,
  openTime: '17:00:00',
  closeTime: '22:00:00',
  servesDesc: 'Dinner',
}

describe('ships list and get (S4)', () => {
  it('lists every ship with counts and the lock state, readable by trip planners', async () => {
    const { agent } = await signIn('planner')
    const res = await agent.get('/api/ships')
    expect(res.status).toBe(200)
    const aurora = res.body.find((s: { shipId: number }) => s.shipId === AURORA)
    const meridian = res.body.find((s: { shipId: number }) => s.shipId === MERIDIAN)
    expect(aurora).toMatchObject({ locked: true, cabinCount: 360, restaurantCount: 9 })
    expect(aurora.lockedByTrip).toMatchObject({ tripId: expect.any(Number), tripName: expect.any(String) })
    expect(aurora.tripCount).toBeGreaterThan(0)
    expect(meridian).toMatchObject({ locked: false, lockedByTrip: null, tripCount: 0 })
  })

  it('bookings-only staff cannot list ships; planners cannot open the ship page', async () => {
    const desk = await signIn('desk')
    expect((await desk.agent.get('/api/ships')).status).toBe(403)
    const planner = await signIn('planner')
    expect((await planner.agent.get(`/api/ships/${MERIDIAN}`)).status).toBe(403)
  })

  it('404 for an unknown ship', async () => {
    const { agent } = await signIn('admin')
    expect((await agent.get('/api/ships/999')).status).toBe(404)
    expect((await agent.get('/api/ships/999/cabins')).status).toBe(404)
  })
})

describe('R5 structure lock', () => {
  it('locked ship: every structure mutation returns STRUCTURE_LOCKED and writes nothing', async () => {
    const { agent, db } = await signIn('admin')
    const before = db.store.tables.AK_STATEROOM.length
    const calls = [
      agent.post(`/api/ships/${AURORA}/cabins/batch`).send({
        create: [{ deckNumber: 11, cabinNumber: '1101', stateroomTypeId: anyTypeId(db), location: 'FORWARD' }],
        update: [],
      }),
      agent.post(`/api/ships/${AURORA}/entertainment-units/batch`).send({ create: [{ entertainmentId: anyEntId(db), floorNumber: 3 }], update: [] }),
      agent.post(`/api/ships/${AURORA}/restaurants/batch`).send({ create: [restaurant], update: [] }),
    ]
    for (const res of await Promise.all(calls)) {
      expect(res.status).toBe(423)
      expect(res.body.error).toMatchObject({ code: 'STRUCTURE_LOCKED', rule: 'R5_STRUCTURE_LOCKED' })
      expect(res.body.error.message).toMatch(/^Structure locked: .+ sails on Aurora\./)
    }
    expect(db.store.tables.AK_STATEROOM.length).toBe(before)
  })

  it('editable ship: the same mutations save', async () => {
    const { agent, db } = await signIn('admin')
    const cabins = await agent.post(`/api/ships/${MERIDIAN}/cabins/batch`).send({
      create: [{ deckNumber: 11, cabinNumber: '1101', stateroomTypeId: anyTypeId(db), location: 'FORWARD' }],
      update: [],
    })
    expect(cabins.status).toBe(200)
    expect(cabins.body.saved).toBe(true)
    expect(cabins.body.rows).toHaveLength(361)

    const units = await agent.post(`/api/ships/${MERIDIAN}/entertainment-units/batch`).send({ create: [{ entertainmentId: anyEntId(db), floorNumber: 3 }], update: [] })
    expect(units.body.saved).toBe(true)
    const restaurants = await agent.post(`/api/ships/${MERIDIAN}/restaurants/batch`).send({ create: [restaurant], update: [] })
    expect(restaurants.body.saved).toBe(true)
    expect(restaurants.body.rows).toHaveLength(10)
  })

  it('a ship locks as soon as a trip references it', async () => {
    const { agent, db } = await signIn('admin')
    db.store.tables.AK_TRIP.push({ TRIP_ID: 900, SHIP_ID: MERIDIAN, TRIP_NAME: 'Baltic Summer 27' })
    const res = await agent.post(`/api/ships/${MERIDIAN}/restaurants/batch`).send({ create: [restaurant], update: [] })
    expect(res.status).toBe(423)
    expect(res.body.error.message).toContain('Baltic Summer 27 sails on Meridian')
  })
})

describe('cabin batch save', () => {
  it('rejects a cabin number already on the ship and writes nothing', async () => {
    const { agent, db } = await signIn('admin')
    const before = db.store.tables.AK_STATEROOM.length
    const res = await agent.post(`/api/ships/${MERIDIAN}/cabins/batch`).send({
      create: [
        { deckNumber: 11, cabinNumber: '1101', stateroomTypeId: anyTypeId(db), location: 'FORWARD' },
        { deckNumber: 7, cabinNumber: '742', stateroomTypeId: anyTypeId(db), location: 'RIGHT' },
      ],
      update: [],
    })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      saved: false,
      rowErrors: [{ section: 'create', index: 1, code: 'CONFLICT', field: 'cabinNumber', message: 'Cabin 742 is already on this ship' }],
    })
    expect(db.store.tables.AK_STATEROOM.length).toBe(before)
  })

  it('rejects the same new number twice in one batch', async () => {
    const { agent, db } = await signIn('admin')
    const row = { deckNumber: 11, cabinNumber: '1101', stateroomTypeId: anyTypeId(db), location: 'FORWARD' }
    const res = await agent.post(`/api/ships/${MERIDIAN}/cabins/batch`).send({ create: [row, row], update: [] })
    expect(res.body.saved).toBe(false)
    expect(res.body.rowErrors).toMatchObject([{ section: 'create', index: 1, code: 'CONFLICT' }])
  })

  it('updates a cabin and allows swapping two numbers in one save', async () => {
    const { agent } = await signIn('admin')
    const list = (await agent.get(`/api/ships/${MERIDIAN}/cabins`)).body
    const a = list.find((c: { cabinNumber: string }) => c.cabinNumber === '742')
    const b = list.find((c: { cabinNumber: string }) => c.cabinNumber === '744')
    const strip = ({ stateroomId, deckNumber, cabinNumber, stateroomTypeId, location }: typeof a) => ({ stateroomId, deckNumber, cabinNumber, stateroomTypeId, location })
    const res = await agent.post(`/api/ships/${MERIDIAN}/cabins/batch`).send({
      create: [],
      update: [{ ...strip(a), cabinNumber: '744' }, { ...strip(b), cabinNumber: '742' }],
    })
    expect(res.body.saved).toBe(true)
    expect(res.body.rows.find((c: { stateroomId: number }) => c.stateroomId === a.stateroomId).cabinNumber).toBe('744')
  })

  it('rejects an unknown stateroom type and a cabin from another ship', async () => {
    const { agent, db } = await signIn('admin')
    const auroraCabin = db.store.tables.AK_STATEROOM.find((s) => s.SHIP_ID === AURORA)!
    const res = await agent.post(`/api/ships/${MERIDIAN}/cabins/batch`).send({
      create: [{ deckNumber: 11, cabinNumber: '1101', stateroomTypeId: 999, location: 'FORWARD' }],
      update: [{ stateroomId: auroraCabin.STATEROOM_ID, deckNumber: 11, cabinNumber: '1102', stateroomTypeId: anyTypeId(db), location: 'AFTER' }],
    })
    expect(res.body.saved).toBe(false)
    expect(res.body.rowErrors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ section: 'create', index: 0, field: 'stateroomTypeId' }),
        expect.objectContaining({ section: 'update', index: 0, field: 'stateroomId' }),
      ]),
    )
  })

  it('findDuplicateCabins compares case-insensitively', () => {
    expect(findDuplicateCabins([{ stateroomId: 1, cabinNumber: 'A1' }], [], [{ cabinNumber: 'a1' }])).toHaveLength(1)
    expect(findDuplicateCabins([{ stateroomId: 1, cabinNumber: 'A1' }], [], [{ cabinNumber: 'A2' }])).toHaveLength(0)
  })
})

describe('entertainment units and restaurants', () => {
  it('a new unit gets the next sequence for its entertainment; floors update', async () => {
    const { agent, db } = await signIn('admin')
    const units = (await agent.get(`/api/ships/${MERIDIAN}/entertainment-units`)).body
    const first = units[0]
    const res = await agent.post(`/api/ships/${MERIDIAN}/entertainment-units/batch`).send({
      create: [{ entertainmentId: first.entertainmentId, floorNumber: 2 }],
      update: [{ entertainmentId: first.entertainmentId, unitSeq: first.unitSeq, floorNumber: 9 }],
    })
    expect(res.body.saved).toBe(true)
    const same = res.body.rows.filter((u: { entertainmentId: number }) => u.entertainmentId === first.entertainmentId)
    expect(Math.max(...same.map((u: { unitSeq: number }) => u.unitSeq))).toBe(units.filter((u: { entertainmentId: number }) => u.entertainmentId === first.entertainmentId).length + 1)
    expect(same.find((u: { unitSeq: number }) => u.unitSeq === first.unitSeq).floorNumber).toBe(9)
    expect(db.store.tables.AK_ENTERTAINMENT_UNIT.filter((u) => u.SHIP_ID === MERIDIAN)).toHaveLength(units.length + 1)
  })

  it('rejects cuisine on a non-specialty restaurant', async () => {
    const { agent } = await signIn('admin')
    const res = await agent.post(`/api/ships/${MERIDIAN}/restaurants/batch`).send({ create: [{ ...restaurant, category: 'BAR' }], update: [] })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION')
  })
})

describe('new ship from the default layout', () => {
  it('creates the ship only and returns the layout as a draft, which then saves', async () => {
    const { agent, db } = await signIn('admin')
    const before = db.store.tables.AK_STATEROOM.length
    const res = await agent.post('/api/ships').send({ shipName: 'Solstice', fromDefaultLayout: true })
    expect(res.status).toBe(200)
    expect(res.body.ship).toMatchObject({ shipName: 'Solstice', cabinCount: 0, locked: false })
    expect(res.body.draft.cabins).toHaveLength(360)
    expect(res.body.draft.restaurants).toHaveLength(9)
    expect(db.store.tables.AK_STATEROOM.length).toBe(before)

    const shipId = res.body.ship.shipId
    const saved = await agent.post(`/api/ships/${shipId}/cabins/batch`).send({ create: res.body.draft.cabins, update: [] })
    expect(saved.body.saved).toBe(true)
    expect(saved.body.rows).toHaveLength(360)
  })

  it('without the default layout there is no draft', async () => {
    const { agent } = await signIn('admin')
    const res = await agent.post('/api/ships').send({ shipName: 'Solstice', fromDefaultLayout: false })
    expect(res.body.draft).toBeNull()
    expect((await agent.get('/api/ships/default-layout')).body.cabins).toHaveLength(360)
  })
})
