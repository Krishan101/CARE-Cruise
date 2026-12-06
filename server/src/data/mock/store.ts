import type { TableName, Tables } from '@care/shared/schema'

/** Every AK_ table as an array of rows (UPPER_SNAKE columns, 'T'|'F' flags). */
export type MockTables = { [K in TableName]: Tables[K][] }

/** Tables with a single surrogate integer PK, and that PK column. */
export const SEQUENCE_COLUMNS = {
  AK_SHIP: 'SHIP_ID',
  AK_PORT: 'PORT_ID',
  AK_STATEROOM_TYPE: 'STATEROOM_TYPE_ID',
  AK_ENTERTAINMENT: 'ENTERTAINMENT_ID',
  AK_PACKAGE: 'PACKAGE_ID',
  AK_STATEROOM: 'STATEROOM_ID',
  AK_RESTAURANT: 'RESTAURANT_ID',
  AK_PASSENGER: 'PASSENGER_ID',
  AK_USER_ACCOUNT: 'ACCOUNT_ID',
  AK_TRIP: 'TRIP_ID',
  AK_GUEST_GROUP: 'GROUP_ID',
  AK_ENT_RESERVATION: 'RESERVATION_ID',
  AK_PAYMENT: 'PAYMENT_ID',
} as const satisfies Partial<Record<TableName, string>>

export type SequenceTable = keyof typeof SEQUENCE_COLUMNS

/**
 * In-memory database for DATA_SOURCE=mock. Rows are plain objects of the shared
 * table types; modules read and write `store.tables.*` directly inside their mock repos.
 */
export class MockStore {
  tables: MockTables
  private sequences: Record<SequenceTable, number>
  private queue: Promise<unknown> = Promise.resolve()

  constructor(tables: MockTables) {
    this.tables = tables
    this.sequences = {} as Record<SequenceTable, number>
    for (const [table, column] of Object.entries(SEQUENCE_COLUMNS) as [SequenceTable, string][]) {
      const rows = tables[table] as unknown as Record<string, number>[]
      this.sequences[table] = rows.reduce((max, r) => Math.max(max, r[column] ?? 0), 0)
    }
  }

  /** Next surrogate id for `table` (like AUTO_INCREMENT; never reused, even after a rollback). */
  nextId(table: SequenceTable): number {
    this.sequences[table] += 1
    return this.sequences[table]
  }

  /**
   * Runs `fn` as one unit: if it throws, every table is restored to the state before it ran.
   * Transactions are serialised so an awaited step can't interleave with another one.
   */
  transaction<T>(fn: () => T | Promise<T>): Promise<T> {
    const run = async () => {
      const snapshot = structuredClone(this.tables)
      try {
        return await fn()
      } catch (err) {
        this.tables = snapshot
        throw err
      }
    }
    const result = this.queue.then(run, run)
    this.queue = result.catch(() => undefined)
    return result
  }
}
