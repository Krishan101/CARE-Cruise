import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { tripDetailSchema, tripListSchema } from '@care/shared/api'
import { createApp } from '../../app.ts'
import { createMockDb } from '../../data/index.ts'
import { DEV_PASSWORDS } from '../../data/mock/seed.ts'
import { tripStatus } from './read.ts'

async function as(username: keyof typeof DEV_PASSWORDS) {
  const db = createMockDb()
  const agent = request.agent(createApp({ db }))
  await agent.post('/api/auth/login').send({ username, password: DEV_PASSWORDS[username] })
  return { agent, db }
}

const SPRING = [
  { portId: 1, arrivalDateTime: null, departureDateTime: '2026-04-12T17:00:00' },
  { portId: 2, arrivalDateTime: '2026-04-13T08:00:00', departureDateTime: null },
]

describe('trips (S5)', () => {
  it('lists every trip with its derived summary, readable by bookings-only staff', async () => {
    const { agent } = await as('desk')
    const res = await agent.get('/api/trips')
    expect(res.status).toBe(200)
    const list = tripListSchema.parse(res.body)
    const spring = list.find((t) => t.tripName === 'Mediterranean Spring 26')!
    expect(spring.summary).toMatchObject({ startPortName: 'Barcelona', endPortName: 'Civitavecchia', nights: 7 })
    expect(spring.groupCount).toBeGreaterThan(0)
    expect(spring.cabinsOffered).toBeGreaterThan(spring.cabinsBooked)
  })

  it('bookings-only staff cannot create a trip', async () => {
    const { agent } = await as('desk')
    expect((await agent.post('/api/trips').send({ tripName: 'X', shipId: 2 })).status).toBe(403)
  })

  it('planner creates a trip, then saves an itinerary', async () => {
    const { agent } = await as('planner')
    const created = await agent.post('/api/trips').send({ tripName: 'Spring on Meridian', shipId: 2 })
    expect(created.status).toBe(201)
    expect(created.body.summary).toBeNull()
    const res = await agent.put(`/api/trips/${created.body.tripId}/segments`).send({ segments: SPRING })
    expect(res.status).toBe(200)
    const trip = tripDetailSchema.parse(res.body)
    expect(trip.segments.map((s) => s.segmentSequence)).toEqual([1, 2])
    expect(trip.summary).toMatchObject({ nights: 1, startPortName: 'Barcelona' })
  })

  it('R3: an overlapping itinerary on the same ship is blocked, naming the other trip', async () => {
    const { agent } = await as('planner')
    const created = await agent.post('/api/trips').send({ tripName: 'Clash', shipId: 1 })
    const res = await agent.put(`/api/trips/${created.body.tripId}/segments`).send({ segments: SPRING })
    expect(res.status).toBe(422)
    expect(res.body.error).toMatchObject({ code: 'RULE_VIOLATION', rule: 'R3_TRIP_OVERLAP' })
    expect(res.body.error.message).toContain('Mediterranean Spring 26')
  })

  it('R3: a same-day turnaround after another trip is allowed', async () => {
    const { agent } = await as('planner')
    const created = await agent.post('/api/trips').send({ tripName: 'After Aegean', shipId: 1 })
    const aegean = (await agent.get('/api/trips')).body.find((t: { tripName: string }) => t.tripName === 'Aegean Highlights')
    const end: string = aegean.summary.endDateTime
    const day = end.slice(0, 10)
    const res = await agent.put(`/api/trips/${created.body.tripId}/segments`).send({
      segments: [
        { portId: aegean.summary.endPortId, arrivalDateTime: null, departureDateTime: `${day}T23:00:00` },
        { portId: 1, arrivalDateTime: '2027-01-10T08:00:00', departureDateTime: null },
      ],
    })
    expect(res.status).toBe(200)
  })

  it('rejects a broken itinerary before saving', async () => {
    const { agent } = await as('planner')
    const res = await agent.put('/api/trips/1/segments').send({
      segments: [SPRING[0], { ...SPRING[1], portId: 1 }],
    })
    expect(res.status).toBe(400)
  })

  it('status follows the dates', () => {
    expect(tripStatus('2026-04-12T17:00:00', '2026-04-19T06:00:00', '2026-04-01T00:00:00')).toBe('UPCOMING')
    expect(tripStatus('2026-04-12T17:00:00', '2026-04-19T06:00:00', '2026-04-15T00:00:00')).toBe('SAILING')
    expect(tripStatus('2026-04-12T17:00:00', '2026-04-19T06:00:00', '2026-05-01T00:00:00')).toBe('COMPLETED')
  })
})
