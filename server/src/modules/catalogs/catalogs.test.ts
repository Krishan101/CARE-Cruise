import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { entertainmentListSchema, packageListSchema, portListSchema, stateroomTypeListSchema } from '@care/shared/api'
import { createApp } from '../../app.ts'
import { createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS } from '../../data/mock/seed.ts'

type StaffUser = 'admin' | 'planner' | 'desk'

async function signIn(username: StaffUser, db = createMockDb()) {
  const agent = request.agent(createApp({ db }))
  const res = await agent.post('/api/auth/login').send({ username, password: DEV_PASSWORDS[username] })
  expect(res.status).toBe(200)
  return { agent, db }
}

const PORT = {
  portName: 'Valletta',
  streetAddress: 'Pinto Wharf',
  city: 'Floriana',
  country: 'Malta',
  nearestAirportName: 'Malta International',
  numParkingSpots: 0,
}
const STATEROOM_TYPE = { typeName: 'Family suite', sizeSqft: 420, numBeds: 4, numBathrooms: 1.5, numBalconies: 0 }
const ENTERTAINMENT = { entertainmentName: 'Escape room', feeUsd: 0, minAge: 0 }
const PACKAGE = { packageName: 'Wi-Fi plus', packageCategory: 'INTERNET', pricingUnit: 'PER_TRIP', priceUsd: 12.34, minAge: null }

describe('catalog lists (S3)', () => {
  it.each(['admin', 'planner', 'desk'] as const)('ports.list returns every port, sorted by name, for %s', async (user) => {
    const { agent, db } = await signIn(user)
    const res = await agent.get('/api/ports')
    expect(res.status).toBe(200)
    const ports = portListSchema.parse(res.body)
    expect(ports).toHaveLength(db.store.tables.AK_PORT.length)
    expect(ports.map((p) => p.portName)).toEqual(db.store.tables.AK_PORT.map((p) => p.PORT_NAME).sort((a, b) => a.localeCompare(b)))
    const seeded = db.store.tables.AK_PORT[0]!
    expect(ports.find((p) => p.portId === seeded.PORT_ID)).toEqual({
      portId: seeded.PORT_ID,
      portName: seeded.PORT_NAME,
      streetAddress: seeded.STREET_ADDRESS,
      city: seeded.CITY,
      state: seeded.STATE,
      country: seeded.COUNTRY,
      postalCode: seeded.POSTAL_CODE,
      nearestAirportName: seeded.NEAREST_AIRPORT_NAME,
      numParkingSpots: seeded.NUM_PARKING_SPOTS,
    })
  })

  it('the other lists match their schemas and hold every seeded row', async () => {
    const { agent, db } = await signIn('desk')
    const t = db.store.tables
    expect(stateroomTypeListSchema.parse((await agent.get('/api/stateroom-types')).body)).toHaveLength(t.AK_STATEROOM_TYPE.length)
    expect(entertainmentListSchema.parse((await agent.get('/api/entertainment')).body)).toHaveLength(t.AK_ENTERTAINMENT.length)
    expect(packageListSchema.parse((await agent.get('/api/packages')).body)).toHaveLength(t.AK_PACKAGE.length)
  })
})

describe('catalog writes are admin only (S3)', () => {
  it.each([
    ['/api/ports', PORT],
    ['/api/stateroom-types', STATEROOM_TYPE],
    ['/api/entertainment', ENTERTAINMENT],
    ['/api/packages', PACKAGE],
  ])('POST %s: planner gets 403', async (path, body) => {
    const { agent } = await signIn('planner')
    expect((await agent.post(path).send(body)).status).toBe(403)
  })
})

describe('create and update (S3)', () => {
  it('creates a port, stores blank optional text as null, and lists it', async () => {
    const { agent, db } = await signIn('admin')
    const res = await agent.post('/api/ports').send({ ...PORT, state: '  ', postalCode: 'FRN 1914' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ ...PORT, state: null, postalCode: 'FRN 1914' })
    expect(db.store.tables.AK_PORT.find((p) => p.PORT_ID === res.body.portId)).toMatchObject({ STATE: null, PORT_NAME: 'Valletta' })
    const list = (await agent.get('/api/ports')).body as { portId: number }[]
    expect(list.some((p) => p.portId === res.body.portId)).toBe(true)
  })

  it.each([
    ['/api/stateroom-types', STATEROOM_TYPE],
    ['/api/entertainment', ENTERTAINMENT],
    ['/api/packages', PACKAGE],
  ])('creates through POST %s', async (path, body) => {
    const { agent } = await signIn('admin')
    const res = await agent.post(path).send(body)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject(body)
  })

  it('omitted minimum age is stored as null (no minimum / general rule)', async () => {
    const { agent } = await signIn('admin')
    const { minAge: _m, ...noAge } = PACKAGE
    const res = await agent.post('/api/packages').send(noAge)
    expect(res.status).toBe(200)
    expect(res.body.minAge).toBeNull()
  })

  it('updates only the fields sent', async () => {
    const { agent, db } = await signIn('admin')
    const before = { ...db.store.tables.AK_STATEROOM_TYPE[0]! }
    const res = await agent.patch(`/api/stateroom-types/${before.STATEROOM_TYPE_ID}`).send({ numBeds: 3 })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ typeName: before.TYPE_NAME, numBeds: 3, sizeSqft: before.SIZE_SQFT })
  })

  it('clears a nullable field when null is sent', async () => {
    const { agent, db } = await signIn('admin')
    const ent = db.store.tables.AK_ENTERTAINMENT.find((e) => e.MIN_AGE != null)!
    const res = await agent.patch(`/api/entertainment/${ent.ENTERTAINMENT_ID}`).send({ minAge: null })
    expect(res.status).toBe(200)
    expect(res.body.minAge).toBeNull()
  })

  it.each([
    ['/api/ports/9999', { portName: 'X' }],
    ['/api/stateroom-types/9999', { numBeds: 2 }],
    ['/api/entertainment/9999', { feeUsd: 1 }],
    ['/api/packages/9999', { priceUsd: 1 }],
  ])('PATCH %s for an unknown id answers 404', async (path, body) => {
    const { agent } = await signIn('admin')
    const res = await agent.patch(path).send(body)
    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })

  it('an empty patch is rejected', async () => {
    const { agent, db } = await signIn('admin')
    const res = await agent.patch(`/api/ports/${db.store.tables.AK_PORT[0]!.PORT_ID}`).send({})
    expect(res.status).toBe(400)
  })
})

/**
 * CHECK domains and ranges (SCHEMA.md): one value that passes and one that violates per check.
 * A violation answers 400 VALIDATION naming the field, and nothing is saved.
 */
const CHECKS: { name: string; path: string; base: Record<string, unknown>; field: string; ok: unknown; bad: unknown }[] = [
  { name: 'port name required', path: '/api/ports', base: PORT, field: 'portName', ok: 'Mdina', bad: '   ' },
  { name: 'port name at most 100', path: '/api/ports', base: PORT, field: 'portName', ok: 'P'.repeat(100), bad: 'P'.repeat(101) },
  { name: 'street address required', path: '/api/ports', base: PORT, field: 'streetAddress', ok: '1 Quay', bad: '' },
  { name: 'city at most 60', path: '/api/ports', base: PORT, field: 'city', ok: 'C'.repeat(60), bad: 'C'.repeat(61) },
  { name: 'state optional, at most 60', path: '/api/ports', base: PORT, field: 'state', ok: null, bad: 'S'.repeat(61) },
  { name: 'country required', path: '/api/ports', base: PORT, field: 'country', ok: 'Malta', bad: '' },
  { name: 'postal code at most 12', path: '/api/ports', base: PORT, field: 'postalCode', ok: 'P'.repeat(12), bad: 'P'.repeat(13) },
  { name: 'nearest airport required', path: '/api/ports', base: PORT, field: 'nearestAirportName', ok: 'MLA', bad: '' },
  { name: 'parking spots >= 0', path: '/api/ports', base: PORT, field: 'numParkingSpots', ok: 0, bad: -1 },
  { name: 'parking spots whole', path: '/api/ports', base: PORT, field: 'numParkingSpots', ok: 250, bad: 2.5 },
  { name: 'type name at most 60', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'typeName', ok: 'T'.repeat(60), bad: 'T'.repeat(61) },
  { name: 'size > 0', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'sizeSqft', ok: 1, bad: 0 },
  { name: 'beds > 0', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'numBeds', ok: 1, bad: 0 },
  { name: 'beds whole', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'numBeds', ok: 2, bad: 1.5 },
  { name: 'bathrooms > 0', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'numBathrooms', ok: 0.5, bad: 0 },
  { name: 'bathrooms 1 decimal', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'numBathrooms', ok: 2.5, bad: 1.25 },
  { name: 'bathrooms fit decimal(2,1)', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'numBathrooms', ok: 9.9, bad: 10 },
  { name: 'balconies >= 0', path: '/api/stateroom-types', base: STATEROOM_TYPE, field: 'numBalconies', ok: 0, bad: -1 },
  { name: 'entertainment name required', path: '/api/entertainment', base: ENTERTAINMENT, field: 'entertainmentName', ok: 'Bingo', bad: '' },
  { name: 'fee >= 0', path: '/api/entertainment', base: ENTERTAINMENT, field: 'feeUsd', ok: 0, bad: -0.01 },
  { name: 'fee 2 decimals', path: '/api/entertainment', base: ENTERTAINMENT, field: 'feeUsd', ok: 19.99, bad: 19.999 },
  { name: 'entertainment min age >= 0', path: '/api/entertainment', base: ENTERTAINMENT, field: 'minAge', ok: null, bad: -1 },
  { name: 'entertainment min age whole', path: '/api/entertainment', base: ENTERTAINMENT, field: 'minAge', ok: 12, bad: 12.5 },
  { name: 'package name at most 80', path: '/api/packages', base: PACKAGE, field: 'packageName', ok: 'N'.repeat(80), bad: 'N'.repeat(81) },
  { name: 'package category in domain', path: '/api/packages', base: PACKAGE, field: 'packageCategory', ok: 'DINING', bad: 'SPA' },
  { name: 'pricing unit in domain', path: '/api/packages', base: PACKAGE, field: 'pricingUnit', ok: 'PER_NIGHT', bad: 'PER_WEEK' },
  { name: 'price >= 0', path: '/api/packages', base: PACKAGE, field: 'priceUsd', ok: 0, bad: -5 },
  { name: 'price 2 decimals', path: '/api/packages', base: PACKAGE, field: 'priceUsd', ok: 55, bad: 55.555 },
  { name: 'package min age >= 0', path: '/api/packages', base: PACKAGE, field: 'minAge', ok: 21, bad: -3 },
]

describe('CHECK domains and ranges on create (S3)', () => {
  it.each(CHECKS)('$name: passes', async ({ path, base, field, ok }) => {
    const { agent } = await signIn('admin')
    const res = await agent.post(path).send({ ...base, [field]: ok })
    expect(res.status).toBe(200)
  })

  it.each(CHECKS)('$name: violation names the field and saves nothing', async ({ path, base, field, bad }) => {
    const { agent } = await signIn('admin')
    const before = (await agent.get(path)).body.length
    const res = await agent.post(path).send({ ...base, [field]: bad })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatchObject({ code: 'VALIDATION', field })
    expect((await agent.get(path)).body.length).toBe(before)
  })
})

describe('CHECK domains and ranges on update (S3)', () => {
  const pathFor = (path: string, db: ReturnType<typeof createMockDb>) => {
    const t = db.store.tables
    const id = {
      '/api/ports': t.AK_PORT[0]!.PORT_ID,
      '/api/stateroom-types': t.AK_STATEROOM_TYPE[0]!.STATEROOM_TYPE_ID,
      '/api/entertainment': t.AK_ENTERTAINMENT[0]!.ENTERTAINMENT_ID,
      '/api/packages': t.AK_PACKAGE[0]!.PACKAGE_ID,
    }[path]
    return `${path}/${id}`
  }

  it.each(CHECKS)('$name: passes', async ({ path, field, ok }) => {
    const { agent, db } = await signIn('admin')
    const res = await agent.patch(pathFor(path, db)).send({ [field]: ok })
    expect(res.status).toBe(200)
  })

  it.each(CHECKS)('$name: violation names the field and leaves the row unchanged', async ({ path, field, bad }) => {
    const { agent, db } = await signIn('admin')
    const before = structuredClone(db.store.tables)
    const res = await agent.patch(pathFor(path, db)).send({ [field]: bad })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatchObject({ code: 'VALIDATION', field })
    expect(db.store.tables).toEqual(before)
  })
})
