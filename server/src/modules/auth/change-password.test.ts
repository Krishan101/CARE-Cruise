import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../app.ts'
import { createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS } from '../../data/mock/seed.ts'

const PRIYA = { username: 'priya.patel@mail.com', password: '19840903' }

async function signIn(creds: { username: string; password: string }) {
  const agent = request.agent(createApp({ db: createMockDb() }))
  const res = await agent.post('/api/auth/login').send(creds)
  expect(res.status).toBe(200)
  return { agent, me: res.body }
}

describe('change password (S1)', () => {
  it('forced reset: blocked elsewhere until the password changes, then cleared', async () => {
    const { agent, me } = await signIn(PRIYA)
    expect(me.mustChangePassword).toBe(true)
    expect((await agent.get('/api/portal/trips')).status).toBe(403)

    const res = await agent.post('/api/auth/change-password').send({ currentPassword: PRIYA.password, newPassword: 'harbour-view-26' })
    expect(res.status).toBe(200)
    expect(res.body.mustChangePassword).toBe(false)
    expect((await agent.get('/api/portal/trips')).status).not.toBe(403)

    await agent.post('/api/auth/logout')
    expect((await agent.post('/api/auth/login').send(PRIYA)).status).toBe(401)
    expect((await agent.post('/api/auth/login').send({ ...PRIYA, password: 'harbour-view-26' })).status).toBe(200)
  })

  it('rejects a wrong current password on the currentPassword field', async () => {
    const { agent } = await signIn({ username: 'desk', password: DEV_PASSWORDS.desk })
    const res = await agent.post('/api/auth/change-password').send({ currentPassword: 'wrong', newPassword: 'harbour-view-26' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatchObject({ code: 'VALIDATION', field: 'currentPassword' })
  })

  it('rejects a short or unchanged new password', async () => {
    const { agent } = await signIn({ username: 'desk', password: DEV_PASSWORDS.desk })
    expect((await agent.post('/api/auth/change-password').send({ currentPassword: DEV_PASSWORDS.desk, newPassword: 'short' })).status).toBe(400)
    expect((await agent.post('/api/auth/change-password').send({ currentPassword: DEV_PASSWORDS.desk, newPassword: DEV_PASSWORDS.desk })).status).toBe(400)
  })

  it('needs a session', async () => {
    const res = await request(createApp({ db: createMockDb() })).post('/api/auth/change-password').send({ currentPassword: 'x', newPassword: 'harbour-view-26' })
    expect(res.status).toBe(401)
  })
})
