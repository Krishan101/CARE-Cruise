import { describe, expect, it } from 'vitest'
import { createMockDb } from '../index.ts'

describe('MockStore', () => {
  it('nextId continues after the seed', () => {
    const { store } = createMockDb()
    const max = Math.max(...store.tables.AK_PASSENGER.map((p) => p.PASSENGER_ID))
    expect(store.nextId('AK_PASSENGER')).toBe(max + 1)
    expect(store.nextId('AK_PASSENGER')).toBe(max + 2)
  })

  it('transaction commits on success', async () => {
    const db = createMockDb()
    await db.transaction(() => {
      db.store.tables.AK_SHIP.push({ SHIP_ID: db.store.nextId('AK_SHIP'), SHIP_NAME: 'Solstice' })
    })
    expect(db.store.tables.AK_SHIP.map((s) => s.SHIP_NAME)).toContain('Solstice')
  })

  it('transaction rolls back every table when it throws', async () => {
    const db = createMockDb()
    const before = structuredClone(db.store.tables)
    await expect(
      db.transaction(async () => {
        db.store.tables.AK_SHIP.push({ SHIP_ID: db.store.nextId('AK_SHIP'), SHIP_NAME: 'Solstice' })
        db.store.tables.AK_PAYMENT[0]!.AMOUNT_USD = 1
        await Promise.resolve()
        throw new Error('boom')
      }),
    ).rejects.toThrow('boom')
    expect(db.store.tables).toEqual(before)
  })

  it('separate mock dbs do not share rows', () => {
    const a = createMockDb()
    const b = createMockDb()
    a.store.tables.AK_SHIP.push({ SHIP_ID: 99, SHIP_NAME: 'Only in a' })
    expect(b.store.tables.AK_SHIP).toHaveLength(2)
  })
})
