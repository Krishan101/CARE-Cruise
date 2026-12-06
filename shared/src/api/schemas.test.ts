import { describe, expect, it } from 'vitest'
import {
  apiErrorSchema,
  applySuggestionBodySchema,
  createPassengerBodySchema,
  createPaymentBodySchema,
  dateSchema,
  dateTimeSchema,
  emailSchema,
  idParamSchema,
  moneySchema,
  replaceSegmentsBodySchema,
  restaurantDraftSchema,
  timeSchema,
} from './index.ts'

describe('common field schemas', () => {
  it('error schema parses the STACK.md example', () => {
    const example = {
      error: {
        code: 'RULE_VIOLATION',
        rule: 'R2_CABIN_CAPACITY',
        message: 'Cabin 742 has 2/2 beds used.',
        field: 'passengerId',
      },
    }
    expect(apiErrorSchema.parse(example)).toEqual(example)
    expect(apiErrorSchema.safeParse({ error: { code: 'TEAPOT', message: 'x' } }).success).toBe(false)
  })
  it('money: ≥ 0 and at most 2 dp', () => {
    expect(moneySchema.safeParse(0).success).toBe(true)
    expect(moneySchema.safeParse(310.1).success).toBe(true)
    expect(moneySchema.safeParse(19.99).success).toBe(true)
    expect(moneySchema.safeParse(1.005).success).toBe(false)
    expect(moneySchema.safeParse(-1).success).toBe(false)
  })
  it('date, ship-local datetime and time formats', () => {
    expect(dateSchema.safeParse('2026-04-12').success).toBe(true)
    expect(dateSchema.safeParse('2026-02-30').success).toBe(false)
    expect(dateTimeSchema.safeParse('2026-04-12T17:00:00').success).toBe(true)
    expect(dateTimeSchema.safeParse('2026-04-12T17:00:00Z').success).toBe(false)
    expect(dateTimeSchema.safeParse('2026-04-12T17:00:00+02:00').success).toBe(false)
    expect(dateTimeSchema.safeParse('2026-04-12 17:00:00').success).toBe(false)
    expect(timeSchema.safeParse('23:59:59').success).toBe(true)
    expect(timeSchema.safeParse('24:00:00').success).toBe(false)
  })
  it('email pattern enforced', () => {
    expect(emailSchema.safeParse('priya.patel@mail.com').success).toBe(true)
    expect(emailSchema.safeParse('priya.patel@mail').success).toBe(false)
    expect(emailSchema.safeParse('priya patel@mail.com').success).toBe(false)
  })
  it('id params are coerced from text', () => {
    expect(idParamSchema.parse('7')).toBe(7)
    expect(idParamSchema.safeParse('default-layout').success).toBe(false)
  })
})

describe('request bodies', () => {
  it('payment amount must be > 0 and method in the enum', () => {
    const ok = { date: '2026-01-12', amount: 1500, method: 'CREDIT' }
    expect(createPaymentBodySchema.safeParse(ok).success).toBe(true)
    expect(createPaymentBodySchema.safeParse({ ...ok, amount: 0 }).success).toBe(false)
    expect(createPaymentBodySchema.safeParse({ ...ok, method: 'CHEQUE' }).success).toBe(false)
  })
  it('passenger create enforces phone pattern', () => {
    const p = {
      firstName: 'Priya',
      lastName: 'Patel',
      dateOfBirth: '1985-03-02',
      gender: 'FEMALE',
      nationality: 'British',
      email: 'priya.patel@mail.com',
      phone: '+44 7700 900123',
      streetAddress: '1 High St',
      city: 'London',
      country: 'UK',
    }
    expect(createPassengerBodySchema.safeParse(p).success).toBe(true)
    expect(createPassengerBodySchema.safeParse({ ...p, phone: 'call me' }).success).toBe(false)
  })
  it('segments: first has no arrival, last no departure, times ascend', () => {
    const segs = () => [
      { portId: 1, arrivalDateTime: null, departureDateTime: '2026-04-12T17:00:00' },
      { portId: 2, arrivalDateTime: '2026-04-13T08:00:00', departureDateTime: '2026-04-13T18:00:00' },
      { portId: 3, arrivalDateTime: '2026-04-19T06:00:00', departureDateTime: null },
      ] as { portId: number; arrivalDateTime: string | null; departureDateTime: string | null }[]
    expect(replaceSegmentsBodySchema.safeParse({ segments: segs() }).success).toBe(true)
    const firstHasArrival = segs()
    firstHasArrival[0]!.arrivalDateTime = '2026-04-12T08:00:00'
    expect(replaceSegmentsBodySchema.safeParse({ segments: firstHasArrival }).success).toBe(false)
    const backwards = segs()
    backwards[1]!.arrivalDateTime = '2026-04-12T10:00:00'
    expect(replaceSegmentsBodySchema.safeParse({ segments: backwards }).success).toBe(false)
    expect(replaceSegmentsBodySchema.safeParse({ segments: segs().slice(0, 1) }).success).toBe(false)
  })
  it('pricing suggestion with scope "selected" needs stateroomIds', () => {
    const perType = [{ stateroomTypeId: 1, base: 120, step: 10 }]
    expect(applySuggestionBodySchema.safeParse({ scope: 'unpriced', perType }).success).toBe(true)
    expect(applySuggestionBodySchema.safeParse({ scope: 'selected', perType }).success).toBe(false)
    expect(applySuggestionBodySchema.safeParse({ scope: 'selected', stateroomIds: [4], perType }).success).toBe(true)
  })
  it('restaurant cuisine only for specialty venues', () => {
    const r = {
      restaurantName: 'Lido buffet',
      category: 'BUFFET',
      cuisine: null,
      floorNumber: 11,
      openTime: '00:00:00',
      closeTime: '23:59:59',
      servesDesc: null,
    }
    expect(restaurantDraftSchema.safeParse(r).success).toBe(true)
    expect(restaurantDraftSchema.safeParse({ ...r, cuisine: 'Italian' }).success).toBe(false)
    expect(restaurantDraftSchema.safeParse({ ...r, category: 'SPECIALTY', cuisine: 'Italian' }).success).toBe(true)
  })
})
