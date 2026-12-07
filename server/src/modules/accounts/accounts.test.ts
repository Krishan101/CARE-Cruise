import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../app.ts'
import { createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS, SEED } from '../../data/mock/seed.ts'

const A = SEED.accounts
const NEW_STAFF = {
  firstName: 'Jo',
  lastName: 'Ortiz',
  username: 'jo.ortiz',
  permissionLevel: 'BOOKINGS_ONLY',
  initialPassword: 'temporary-26',
} as const

async function signIn(username: keyof typeof DEV_PASSWORDS, db = createMockDb()) {
  const agent = request.agent(createApp({ db }))
  const res = await agent.post('/api/auth/login').send({ username, password: DEV_PASSWORDS[username] })
  expect(res.status).toBe(200)
  return { agent, db }
}

describe('staff accounts (S2)', () => {
  describe('R9: admin only', () => {
    it('admin can list staff accounts, without passenger accounts', async () => {
      const { agent } = await signIn('admin')
      const res = await agent.get('/api/staff-accounts')
      expect(res.status).toBe(200)
      expect(res.body.map((a: { username: string }) => a.username)).toEqual(['admin', 'planner', 'desk', 'former'])
      expect(res.body[1]).toMatchObject({
        permissionLevel: 'TRIPS_AND_BOOKINGS',
        isActive: true,
        createdBy: { accountId: A.ADMIN, displayName: 'Alex Morgan' },
      })
      expect(res.body[0].createdBy).toBeNull()
    })

    it.each(['planner', 'desk'] as const)('%s gets 403 on every staff account endpoint', async (who) => {
      const { agent } = await signIn(who)
      for (const res of [
        await agent.get('/api/staff-accounts'),
        await agent.post('/api/staff-accounts').send(NEW_STAFF),
        await agent.patch(`/api/staff-accounts/${A.DESK}`).send({ isActive: false }),
      ]) {
        expect(res.status).toBe(403)
        expect(res.body.error).toMatchObject({ code: 'FORBIDDEN', rule: 'R9_PERMISSION' })
      }
    })

    it('anonymous gets 401', async () => {
      const res = await request(createApp({ db: createMockDb() })).get('/api/staff-accounts')
      expect(res.status).toBe(401)
    })
  })

  describe('create (R10: STAFF supertype + subtype row in one transaction)', () => {
    it('creates AK_USER_ACCOUNT as STAFF with a matching AK_STAFF_ACCOUNT row and a forced reset', async () => {
      const { agent, db } = await signIn('admin')
      const res = await agent.post('/api/staff-accounts').send(NEW_STAFF)
      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        username: 'jo.ortiz',
        firstName: 'Jo',
        lastName: 'Ortiz',
        permissionLevel: 'BOOKINGS_ONLY',
        isActive: true,
        mustChangePassword: true,
        createdBy: { accountId: A.ADMIN },
      })
      const t = db.store.tables
      const account = t.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === res.body.accountId)!
      expect(account).toMatchObject({ ACCOUNT_TYPE: 'STAFF', IS_ACTIVE: 'T', MUST_CHANGE_PASSWORD: 'T', CREATED_BY: A.ADMIN })
      expect(account.PASSWORD_HASH).not.toBe(NEW_STAFF.initialPassword)
      expect(t.AK_STAFF_ACCOUNT.filter((s) => s.ACCOUNT_ID === account.ACCOUNT_ID)).toEqual([
        { ACCOUNT_ID: account.ACCOUNT_ID, FIRST_NAME: 'Jo', LAST_NAME: 'Ortiz', PERMISSION_LEVEL: 'BOOKINGS_ONLY' },
      ])
      expect(t.AK_PASSENGER_ACCOUNT.some((p) => p.ACCOUNT_ID === account.ACCOUNT_ID)).toBe(false)

      const login = await request(createApp({ db })).post('/api/auth/login').send({ username: 'jo.ortiz', password: 'temporary-26' })
      expect(login.status).toBe(200)
      expect(login.body).toMatchObject({ role: 'BOOKINGS_ONLY', mustChangePassword: true })
    })

    it('rejects a taken username (any case) and writes nothing', async () => {
      const { agent, db } = await signIn('admin')
      const before = db.store.tables.AK_USER_ACCOUNT.length
      const res = await agent.post('/api/staff-accounts').send({ ...NEW_STAFF, username: 'Planner' })
      expect(res.status).toBe(409)
      expect(res.body.error).toMatchObject({ code: 'CONFLICT', field: 'username', existingId: A.PLANNER })
      expect(db.store.tables.AK_USER_ACCOUNT).toHaveLength(before)
      expect(db.store.tables.AK_STAFF_ACCOUNT).toHaveLength(4)
    })

    it('rejects an invalid body', async () => {
      const { agent } = await signIn('admin')
      const res = await agent.post('/api/staff-accounts').send({ ...NEW_STAFF, permissionLevel: 'PASSENGER', initialPassword: 'short' })
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('VALIDATION')
    })
  })

  describe('update', () => {
    it('changes the access level', async () => {
      const { agent } = await signIn('admin')
      const res = await agent.patch(`/api/staff-accounts/${A.DESK}`).send({ permissionLevel: 'TRIPS_AND_BOOKINGS' })
      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ accountId: A.DESK, permissionLevel: 'TRIPS_AND_BOOKINGS', isActive: true })
    })

    it('deactivating ends the session and blocks sign-in; reactivating restores it', async () => {
      const { agent, db } = await signIn('admin')
      const desk = await signIn('desk', db)
      expect((await desk.agent.get('/api/auth/me')).status).toBe(200)

      const off = await agent.patch(`/api/staff-accounts/${A.DESK}`).send({ isActive: false })
      expect(off.status).toBe(200)
      expect(off.body.isActive).toBe(false)
      expect((await desk.agent.get('/api/auth/me')).status).toBe(401)
      const app = createApp({ db })
      expect((await request(app).post('/api/auth/login').send({ username: 'desk', password: DEV_PASSWORDS.desk })).status).toBe(401)

      expect((await agent.patch(`/api/staff-accounts/${A.DESK}`).send({ isActive: true })).body.isActive).toBe(true)
      expect((await request(app).post('/api/auth/login').send({ username: 'desk', password: DEV_PASSWORDS.desk })).status).toBe(200)
    })

    it("an admin can't deactivate or demote their own account", async () => {
      const { agent } = await signIn('admin')
      const off = await agent.patch(`/api/staff-accounts/${A.ADMIN}`).send({ isActive: false })
      expect(off.status).toBe(400)
      expect(off.body.error).toMatchObject({ code: 'VALIDATION', field: 'isActive' })
      const demote = await agent.patch(`/api/staff-accounts/${A.ADMIN}`).send({ permissionLevel: 'BOOKINGS_ONLY' })
      expect(demote.status).toBe(400)
      expect(demote.body.error).toMatchObject({ code: 'VALIDATION', field: 'permissionLevel' })
    })

    it('a passenger account or unknown id is not a staff account', async () => {
      const { agent } = await signIn('admin')
      expect((await agent.patch(`/api/staff-accounts/${A.CHIDI}`).send({ isActive: false })).status).toBe(404)
      expect((await agent.patch('/api/staff-accounts/999').send({ isActive: false })).status).toBe(404)
    })

    it('rejects an empty change', async () => {
      const { agent } = await signIn('admin')
      expect((await agent.patch(`/api/staff-accounts/${A.DESK}`).send({})).status).toBe(400)
    })
  })

  describe('R10: STAFF account without its subtype row', () => {
    it('is refused with R10 on update and left out of the list', async () => {
      const { agent, db } = await signIn('admin')
      db.store.tables.AK_STAFF_ACCOUNT = db.store.tables.AK_STAFF_ACCOUNT.filter((s) => s.ACCOUNT_ID !== A.FORMER)
      const res = await agent.patch(`/api/staff-accounts/${A.FORMER}`).send({ isActive: true })
      expect(res.status).toBe(422)
      expect(res.body.error).toMatchObject({ code: 'RULE_VIOLATION', rule: 'R10_ACCOUNT_TYPE_MISMATCH' })
      const list = await agent.get('/api/staff-accounts')
      expect(list.body.map((a: { accountId: number }) => a.accountId)).not.toContain(A.FORMER)
    })
  })
})
