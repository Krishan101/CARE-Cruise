import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { meSchema } from '@care/shared/api'
import { createApp } from '../../app.ts'
import { createDb, createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS, SEED } from '../../data/mock/seed.ts'

function setup() {
  const db = createMockDb()
  return { db, app: createApp({ db }) }
}

describe('auth', () => {
  it.each([
    ['admin', DEV_PASSWORDS.admin, 'ADMIN', 'Alex Morgan'],
    ['planner', DEV_PASSWORDS.planner, 'TRIPS_AND_BOOKINGS', 'Jordan Lee'],
    ['desk', DEV_PASSWORDS.desk, 'BOOKINGS_ONLY', 'Sam Rivera'],
  ])('%s can log in and read me', async (username, password, role, displayName) => {
    const { app } = setup()
    const agent = request.agent(app)
    const login = await agent.post('/api/auth/login').send({ username, password })
    expect(login.status).toBe(200)
    expect(meSchema.parse(login.body)).toMatchObject({ role, displayName, accountType: 'STAFF', passengerId: null })
    const cookie = login.headers['set-cookie']?.[0] ?? ''
    expect(cookie).toMatch(/care\.sid=/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(200)
    expect(me.body).toEqual(login.body)
  })

  it('passenger logs in with email; permissionLevel null', async () => {
    const { app } = setup()
    const res = await request(app).post('/api/auth/login').send({ username: 'Chidi.Okafor@mail.com', password: DEV_PASSWORDS.chidi })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ role: 'PASSENGER', permissionLevel: null, passengerId: SEED.passengers.CHIDI, mustChangePassword: false })
  })

  it('rejects a wrong password with a generic message', async () => {
    const { app } = setup()
    const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'nope' })
    expect(res.status).toBe(401)
    expect(res.body.error).toEqual({ code: 'UNAUTHENTICATED', message: 'Username or password is incorrect.' })
  })

  it('an inactive account cannot log in', async () => {
    const { app } = setup()
    const res = await request(app).post('/api/auth/login').send({ username: 'former', password: DEV_PASSWORDS.former })
    expect(res.status).toBe(401)
    expect(res.body.error.message).toMatch(/deactivated/)
  })

  it('a session stops working once its account is deactivated', async () => {
    const { app, db } = setup()
    const agent = request.agent(app)
    await agent.post('/api/auth/login').send({ username: 'desk', password: DEV_PASSWORDS.desk })
    expect((await agent.get('/api/auth/me')).status).toBe(200)
    const row = db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === SEED.accounts.DESK)!
    row.IS_ACTIVE = 'F'
    const res = await agent.get('/api/auth/me')
    expect(res.status).toBe(401)
    expect(res.body.error.message).toMatch(/deactivated/)
    row.IS_ACTIVE = 'T'
    expect((await agent.get('/api/auth/me')).status).toBe(401)
  })

  it('login validates the body', async () => {
    const { app } = setup()
    const res = await request(app).post('/api/auth/login').send({ password: 'x' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatchObject({ code: 'VALIDATION', field: 'username' })
  })

  it('change-password is left to S1 (501)', async () => {
    const { app } = setup()
    const agent = request.agent(app)
    await agent.post('/api/auth/login').send({ username: 'priya.patel@mail.com', password: '19840903' })
    const res = await agent.post('/api/auth/change-password').send({ currentPassword: '19840903', newPassword: 'longer-pass-1' })
    expect(res.status).toBe(501)
  })

  it('DATA_SOURCE=mysql fails fast', () => {
    expect(() => createDb('mysql')).toThrow(/not implemented until Q4/)
  })
})
