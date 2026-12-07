import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { ENDPOINTS, ROLES, type EndpointDef, type Role } from '@care/shared/api'
import { createApp } from '../app.ts'
import { createMockDb } from '../data/index.ts'
import { DEV_PASSWORDS } from '../data/mock/seed.ts'
import { MODULE_HANDLERS } from './registry.ts'

type Agent = ReturnType<typeof request.agent>
const all: readonly EndpointDef[] = ENDPOINTS
const app = createApp({ db: createMockDb() })

const LOGINS: Record<Role, { username: string; password: string }> = {
  ADMIN: { username: 'admin', password: DEV_PASSWORDS.admin },
  TRIPS_AND_BOOKINGS: { username: 'planner', password: DEV_PASSWORDS.planner },
  BOOKINGS_ONLY: { username: 'desk', password: DEV_PASSWORDS.desk },
  PASSENGER: { username: 'chidi.okafor@mail.com', password: DEV_PASSWORDS.chidi },
}

const urlOf = (e: EndpointDef) => e.path.replace(/:\w+/g, '1')
const call = (client: Agent | ReturnType<typeof request>, e: EndpointDef) => {
  const r = client[e.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch'](urlOf(e))
  return e.method === 'GET' ? r : r.send({})
}

async function login(username: string, password: string): Promise<Agent> {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ username, password })
  expect(res.status, `login ${username}`).toBe(200)
  return agent
}

// Logout ends the session, so it's covered separately below.
const table = all.filter((e) => e.id !== 'auth.logout')

describe('RBAC over every endpoint in ENDPOINTS', () => {
  const agents = {} as Record<Role, Agent>
  beforeAll(async () => {
    for (const role of ROLES) agents[role] = await login(LOGINS[role].username, LOGINS[role].password)
  })

  it.each(all.map((e) => [e.id, e] as const))('anonymous → 401 unless PUBLIC: %s', async (_id, e) => {
    const res = await call(request(app), e)
    if (e.roles.includes('PUBLIC')) expect(res.status).not.toBe(401)
    else {
      expect(res.status).toBe(401)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    }
  })

  it.each(table.map((e) => [e.id, e] as const))('wrong role → 403, right role → not 401/403: %s', async (_id, e) => {
    for (const role of ROLES) {
      const res = await call(agents[role], e)
      const allowed = e.roles.includes('PUBLIC') || e.roles.includes(role)
      if (allowed) expect([401, 403], `${role} ${e.id} → ${res.status}`).not.toContain(res.status)
      else {
        expect(res.status, `${role} ${e.id}`).toBe(403)
        expect(res.body.error.code).toBe('FORBIDDEN')
      }
    }
  })

  it('logout works for every role and ends the session', async () => {
    for (const role of ROLES) {
      const agent = await login(LOGINS[role].username, LOGINS[role].password)
      expect((await agent.post('/api/auth/logout')).body).toEqual({ ok: true })
      expect((await agent.get('/api/auth/me')).status).toBe(401)
    }
  })
})

describe('forced password reset gate', () => {
  let priya: Agent
  beforeAll(async () => {
    priya = await login('priya.patel@mail.com', '19840903')
  })

  it('me works and reports the pending change', async () => {
    const res = await priya.get('/api/auth/me')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ role: 'PASSENGER', mustChangePassword: true, displayName: 'Priya Patel', passengerId: 1 })
  })

  it.each(table.map((e) => [e.id, e] as const))('%s', async (_id, e) => {
    const res = await call(priya, e)
    if (e.allowDuringPasswordReset) expect([401, 403]).not.toContain(res.status)
    else {
      expect(res.status).toBe(403)
      expect(res.body.error).toMatchObject({ code: 'FORBIDDEN' })
      expect(res.body.error.message).toMatch(/password/i)
    }
  })
})

describe('registry', () => {
  it('unimplemented endpoints answer 501 NOT_IMPLEMENTED', async () => {
    const admin = await login('admin', DEV_PASSWORDS.admin)
    const res = await admin.get('/api/search?q=patel')
    expect(res.status).toBe(501)
    expect(res.body.error).toMatchObject({ code: 'NOT_IMPLEMENTED' })
    expect(res.body.error.message).toContain('GET /api/search')
  })

  it('unknown /api routes answer 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/nope')
    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })

  it('validates params against the endpoint schema', async () => {
    const admin = await login('admin', DEV_PASSWORDS.admin)
    const res = await admin.get('/api/ships/abc')
    expect(res.status).toBe(400)
    expect(res.body.error).toMatchObject({ code: 'VALIDATION', field: 'shipId' })
  })

  it('maps malformed JSON to VALIDATION', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad')
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION')
  })

  it('dispatches to a module handler with validated, typed input', async () => {
    const custom = createApp({
      db: createMockDb(),
      modules: { ...MODULE_HANDLERS, ships: { 'ships.get': ({ params }) => ({ shipId: params.shipId, shipName: 'X', cabinCount: 0, restaurantCount: 0, entertainmentUnitCount: 0, tripCount: 0, locked: false, lockedByTrip: null }) } },
    })
    const agent = request.agent(custom)
    await agent.post('/api/auth/login').send({ username: 'admin', password: DEV_PASSWORDS.admin })
    const res = await agent.get('/api/ships/2')
    expect(res.status).toBe(200)
    expect(res.body.shipId).toBe(2)
  })

  it('refuses two modules handling the same endpoint', () => {
    const h = { 'auth.me': () => { throw new Error('unused') } }
    expect(() => createApp({ db: createMockDb(), modules: { a: h, b: h } })).toThrow(/handled by both/)
  })
})
