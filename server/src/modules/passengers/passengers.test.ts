import bcrypt from 'bcryptjs'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { defaultPassengerPassword } from '@care/shared/rules'
import { createApp } from '../../app.ts'
import { createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS, SEED } from '../../data/mock/seed.ts'

const NEW = {
  firstName: 'Ines',
  lastName: 'Moreau',
  dateOfBirth: '1990-05-14',
  gender: 'FEMALE',
  nationality: 'French',
  email: 'ines.moreau@mail.fr',
  phone: '+33 6 12 34 56 78',
  streetAddress: '4 Rue Lepic',
  city: 'Paris',
  state: null,
  country: 'France',
  postalCode: '75018',
}

async function staff(username: keyof typeof DEV_PASSWORDS = 'desk') {
  const db = createMockDb()
  const agent = request.agent(createApp({ db }))
  const res = await agent.post('/api/auth/login').send({ username, password: DEV_PASSWORDS[username] })
  expect(res.status).toBe(200)
  return { agent, db }
}

describe('passengers.search', () => {
  it('finds a passenger by exact email (any case) or phone', async () => {
    const { agent } = await staff()
    const byEmail = await agent.get('/api/passengers').query({ email: 'PRIYA.PATEL@mail.com' })
    expect(byEmail.status).toBe(200)
    expect(byEmail.body.map((p: { passengerId: number }) => p.passengerId)).toEqual([SEED.passengers.PRIYA])
    expect(byEmail.body[0]).toMatchObject({ fullName: 'Priya Patel', email: 'priya.patel@mail.com' })
    expect(byEmail.body[0].age).toBeGreaterThan(40)

    const byPhone = await agent.get('/api/passengers').query({ phone: '+447700900456' })
    expect(byPhone.body.map((p: { fullName: string }) => p.fullName)).toEqual(['Raj Patel'])
  })

  it('does not match a partial email', async () => {
    const { agent } = await staff()
    const res = await agent.get('/api/passengers').query({ email: 'priya' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })

  it('filters by name and sorts by last name', async () => {
    const { agent } = await staff()
    const res = await agent.get('/api/passengers').query({ q: 'an' })
    const names: string[] = res.body.map((p: { lastName: string }) => p.lastName)
    expect(names.length).toBeGreaterThan(1)
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names)
  })

  it('needs an email, phone or name', async () => {
    const { agent } = await staff()
    expect((await agent.get('/api/passengers')).status).toBe(400)
  })

  it('reports the group on a trip when tripId is given (R1 hint)', async () => {
    const { agent } = await staff()
    const res = await agent.get('/api/passengers').query({ email: 'raj.patel@mail.com', tripId: SEED.trips.SPRING_26 })
    expect(res.body[0].groupOnTrip).toMatchObject({ groupId: SEED.groups.PATEL })
    const none = await agent.get('/api/passengers').query({ email: 'hannah.becker@mail.de', tripId: SEED.trips.SPRING_26 })
    expect(none.body[0].groupOnTrip).toBeNull()
  })
})

describe('passengers.create (dedupe)', () => {
  it('creates a passenger with unique email and phone', async () => {
    const { agent } = await staff()
    const res = await agent.post('/api/passengers').send(NEW)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ fullName: 'Ines Moreau', groups: [], portalAccount: null, state: null })
    const found = await agent.get('/api/passengers').query({ email: NEW.email })
    expect(found.body[0].passengerId).toBe(res.body.passengerId)
  })

  it('blocks a duplicate email with CONFLICT and the existing id', async () => {
    const { agent } = await staff()
    const res = await agent.post('/api/passengers').send({ ...NEW, email: 'Priya.Patel@mail.com' })
    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({ code: 'CONFLICT', field: 'email', existingId: SEED.passengers.PRIYA })
    expect(res.body.error.message).toContain('Priya Patel')
  })

  it('blocks a duplicate phone (formatting ignored) with CONFLICT and the existing id', async () => {
    const { agent } = await staff()
    const res = await agent.post('/api/passengers').send({ ...NEW, phone: '+44 7700 900 456' })
    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({ code: 'CONFLICT', field: 'phone', existingId: SEED.passengers.RAJ })
  })
})

describe('passengers.get', () => {
  it('returns profile, group history with trip summary, and the portal account', async () => {
    const { agent } = await staff()
    const res = await agent.get(`/api/passengers/${SEED.passengers.PRIYA}`)
    expect(res.status).toBe(200)
    expect(res.body.groups[0]).toMatchObject({ groupId: SEED.groups.PATEL, tripId: SEED.trips.SPRING_26, isLead: true })
    expect(res.body.groups[0].tripSummary).toMatchObject({ nights: 7 })
    expect(res.body.portalAccount).toMatchObject({ username: 'priya.patel@mail.com', isActive: true, mustChangePassword: true })
  })

  it('answers 404 for an unknown passenger', async () => {
    const { agent } = await staff()
    expect((await agent.get('/api/passengers/9999')).status).toBe(404)
  })
})

describe('passengers.update', () => {
  it('saves a change and keeps the portal username in step with the email', async () => {
    const { agent, db } = await staff()
    const res = await agent.patch(`/api/passengers/${SEED.passengers.CHIDI}`).send({ email: 'chidi@mail.ng', city: 'Abuja' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ email: 'chidi@mail.ng', city: 'Abuja', portalAccount: { username: 'chidi@mail.ng' } })
    const acc = db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === SEED.accounts.CHIDI)!
    expect(acc.USERNAME).toBe('chidi@mail.ng')
  })

  it("allows keeping the passenger's own email and phone", async () => {
    const { agent } = await staff()
    const res = await agent.patch(`/api/passengers/${SEED.passengers.RAJ}`).send({ email: 'raj.patel@mail.com', phone: '+44 7700 900456' })
    expect(res.status).toBe(200)
  })

  it("blocks another passenger's email and rolls back", async () => {
    const { agent, db } = await staff()
    const res = await agent.patch(`/api/passengers/${SEED.passengers.RAJ}`).send({ city: 'York', email: 'priya.patel@mail.com' })
    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({ field: 'email', existingId: SEED.passengers.PRIYA })
    expect(db.store.tables.AK_PASSENGER.find((p) => p.PASSENGER_ID === SEED.passengers.RAJ)!.CITY).toBe('Leicester')
  })

  it('blocks an email that another login already uses as its username', async () => {
    const { agent, db } = await staff()
    db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === SEED.accounts.DESK)!.USERNAME = 'taken@mail.com'
    const res = await agent.patch(`/api/passengers/${SEED.passengers.CHIDI}`).send({ email: 'taken@mail.com' })
    expect(res.status).toBe(409)
    expect(db.store.tables.AK_PASSENGER.find((p) => p.PASSENGER_ID === SEED.passengers.CHIDI)!.EMAIL).toBe('chidi.okafor@mail.com')
  })
})

describe('passengers.createAccount', () => {
  it('creates a PASSENGER login: username = email, DOB password (hashed), forced reset', async () => {
    const { agent, db } = await staff()
    const created = await agent.post('/api/passengers').send(NEW)
    const id = created.body.passengerId
    const res = await agent.post(`/api/passengers/${id}/account`)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ username: NEW.email, isActive: true, mustChangePassword: true })

    const t = db.store.tables
    const row = t.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === res.body.accountId)!
    expect(row).toMatchObject({ ACCOUNT_TYPE: 'PASSENGER', MUST_CHANGE_PASSWORD: 'T', CREATED_BY: SEED.accounts.DESK })
    expect(row.PASSWORD_HASH).not.toBe(defaultPassengerPassword(NEW.dateOfBirth))
    expect(await bcrypt.compare('19900514', row.PASSWORD_HASH)).toBe(true)
    expect(t.AK_PASSENGER_ACCOUNT).toContainEqual({ ACCOUNT_ID: row.ACCOUNT_ID, PASSENGER_ID: id })

    const guest = request.agent(createApp({ db }))
    const login = await guest.post('/api/auth/login').send({ username: NEW.email, password: '19900514' })
    expect(login.status).toBe(200)
    expect(login.body).toMatchObject({ role: 'PASSENGER', passengerId: id, mustChangePassword: true })
  })

  it('blocks a second account for the same passenger', async () => {
    const { agent, db } = await staff()
    const before = db.store.tables.AK_USER_ACCOUNT.length
    const res = await agent.post(`/api/passengers/${SEED.passengers.PRIYA}/account`)
    expect(res.status).toBe(409)
    expect(db.store.tables.AK_USER_ACCOUNT.length).toBe(before)
  })

  it('blocks when the email is already a username, writing nothing', async () => {
    const { agent, db } = await staff()
    db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === SEED.accounts.DESK)!.USERNAME = 'raj.patel@mail.com'
    const before = db.store.tables.AK_PASSENGER_ACCOUNT.length
    const res = await agent.post(`/api/passengers/${SEED.passengers.RAJ}/account`)
    expect(res.status).toBe(409)
    expect(res.body.error.field).toBe('email')
    expect(db.store.tables.AK_PASSENGER_ACCOUNT.length).toBe(before)
  })
})

describe('passengers.setAccountActive (R10)', () => {
  it('deactivates and reactivates a passenger account; a deactivated account cannot sign in', async () => {
    const { agent, db } = await staff()
    const off = await agent.patch(`/api/passengers/${SEED.passengers.CHIDI}/account`).send({ isActive: false })
    expect(off.status).toBe(200)
    expect(off.body.isActive).toBe(false)
    const guest = request.agent(createApp({ db }))
    const creds = { username: 'chidi.okafor@mail.com', password: DEV_PASSWORDS.chidi }
    expect((await guest.post('/api/auth/login').send(creds)).status).toBe(401)

    const on = await agent.patch(`/api/passengers/${SEED.passengers.CHIDI}/account`).send({ isActive: true })
    expect(on.body.isActive).toBe(true)
    expect((await guest.post('/api/auth/login').send(creds)).status).toBe(200)
  })

  it('refuses a linked account that is not a PASSENGER account (R10)', async () => {
    const { agent, db } = await staff()
    db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === SEED.accounts.CHIDI)!.ACCOUNT_TYPE = 'STAFF'
    const res = await agent.patch(`/api/passengers/${SEED.passengers.CHIDI}/account`).send({ isActive: false })
    expect(res.status).toBe(422)
    expect(res.body.error).toMatchObject({ code: 'RULE_VIOLATION', rule: 'R10_ACCOUNT_TYPE_MISMATCH' })
  })

  it('answers 404 when the passenger has no account', async () => {
    const { agent } = await staff()
    expect((await agent.patch(`/api/passengers/${SEED.passengers.RAJ}/account`).send({ isActive: false })).status).toBe(404)
  })
})

describe('roles', () => {
  it('every staff level can use the directory; passengers cannot', async () => {
    for (const u of ['admin', 'planner', 'desk'] as const) {
      const { agent } = await staff(u)
      expect((await agent.get('/api/passengers').query({ q: 'Patel' })).status).toBe(200)
    }
    const guest = request.agent(createApp({ db: createMockDb() }))
    await guest.post('/api/auth/login').send({ username: 'chidi.okafor@mail.com', password: DEV_PASSWORDS.chidi })
    expect((await guest.get('/api/passengers').query({ q: 'Patel' })).status).toBe(403)
  })
})
