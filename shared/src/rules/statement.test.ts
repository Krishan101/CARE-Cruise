import { describe, expect, it } from 'vitest'
import { groupStatement, type StatementInput } from './statement.ts'

const patel: StatementInput = {
  nights: 7,
  tripStartDate: '2026-04-12',
  cabins: [
    {
      stateroomId: 1,
      cabinNumber: '742',
      typeName: 'Balcony',
      pricePerNight: 310,
      extraPerPaxNight: 20,
      occupants: [
        { passengerId: 1, dob: '1985-01-01' }, // 41
        { passengerId: 2, dob: '1983-01-01' }, // 43
        { passengerId: 4, dob: '2022-01-01' }, // 4
      ],
    },
    {
      stateroomId: 2,
      cabinNumber: '744',
      typeName: 'Ocean view',
      pricePerNight: 240,
      extraPerPaxNight: null,
      occupants: [
        { passengerId: 3, dob: '2011-01-01' }, // 15
        { passengerId: 5, dob: '1955-01-01' }, // 71
      ],
    },
  ],
  packages: [
    { packageId: 1, name: 'Drinks classic', pricingUnit: 'PER_NIGHT', priceUsd: 55, passengerIds: [1, 2] },
    { packageId: 2, name: 'Wi-Fi trip', pricingUnit: 'PER_TRIP', priceUsd: 89, passengerIds: [3] },
  ],
  entertainment: [
    { reservationId: 1, name: 'Spa thermal suite', feePerGuest: 45, guestCount: 2 },
    { reservationId: 2, name: 'Climbing wall', feePerGuest: 0, guestCount: 3 },
  ],
  payments: [
    { paymentId: 1, date: '2026-01-12', amount: 1500, method: 'CREDIT' },
    { paymentId: 2, date: '2026-03-02', amount: 2000, method: 'CREDIT' },
  ],
}

describe('groupStatement (handoff §8)', () => {
  it('reproduces the Patel family worked example', () => {
    const s = groupStatement(patel)
    expect(s.lines.map((l) => l.amount)).toEqual([2170, 280, 1680, 770, 89, 90, 0])
    expect(s.lines.map((l) => [l.section, l.label, l.working])).toEqual([
      ['cabins', 'Balcony', '$310.00 × 7 nights'],
      ['cabins', 'Extra guests', '$20.00 × 2 guests × 7 nights'],
      ['cabins', 'Ocean view', '$240.00 × 7 nights'],
      ['packages', 'Drinks classic', '$55.00 × 7 nights × 2 guests'],
      ['packages', 'Wi-Fi trip', '$89.00 × 1 guest'],
      ['entertainment', 'Spa thermal suite', '$45.00 × 2 guests'],
      ['entertainment', 'Climbing wall', '$0.00 × 3 guests'],
    ])
    expect(s.lines[1]).toMatchObject({ kind: 'SURCHARGE', cabinNumber: '742', stateroomId: 1 })
    expect(s.charges).toBe(5079)
    expect(s.payments).toBe(3500)
    expect(s.balance).toBe(1579)
    expect(s.status).toBe('OWING')
  })

  it('reports PAID and CREDIT', () => {
    const paid = groupStatement({ ...patel, payments: [{ paymentId: 1, date: '2026-01-12', amount: 5079, method: 'CASH' }] })
    expect(paid).toMatchObject({ balance: 0, status: 'PAID' })
    const credit = groupStatement({ ...patel, payments: [{ paymentId: 1, date: '2026-01-12', amount: 5100, method: 'CASH' }] })
    expect(credit).toMatchObject({ balance: -21, status: 'CREDIT' })
  })

  it('omits the surcharge line when only under-5s share the cabin, and singular night', () => {
    const s = groupStatement({
      nights: 1,
      tripStartDate: '2026-04-12',
      cabins: [
        {
          stateroomId: 1,
          cabinNumber: '742',
          typeName: 'Balcony',
          pricePerNight: 310,
          extraPerPaxNight: 20,
          occupants: [{ passengerId: 4, dob: '2022-01-01' }],
        },
      ],
      packages: [],
      entertainment: [],
      payments: [],
    })
    expect(s.lines).toHaveLength(1)
    expect(s.lines[0]?.working).toBe('$310.00 × 1 night')
  })

  it('does money math in cents (no float drift)', () => {
    const s = groupStatement({
      nights: 3,
      tripStartDate: '2026-04-12',
      cabins: [],
      packages: [{ packageId: 1, name: 'Tea', pricingUnit: 'PER_NIGHT', priceUsd: 0.1, passengerIds: [1, 2, 3] }],
      entertainment: [{ reservationId: 1, name: 'Darts', feePerGuest: 0.2, guestCount: 1 }],
      payments: [{ paymentId: 1, date: '2026-01-01', amount: 0.3, method: 'CASH' }],
    })
    expect(s.lines.map((l) => l.amount)).toEqual([0.9, 0.2])
    expect(s.charges).toBe(1.1)
    expect(s.balance).toBe(0.8)
  })
})
