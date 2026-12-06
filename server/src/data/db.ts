import { seedTables } from './mock/seed.ts'
import { MockStore } from './mock/store.ts'

/**
 * The data source behind the repositories. A module's repo factory switches on `kind`:
 * `mock` reads/writes `store.tables`, `mysql` (Q4, blocked on B3) will use a mysql2 pool.
 */
export type MockDb = {
  kind: 'mock'
  store: MockStore
  /** Multi-table write as one unit: all or nothing. */
  transaction<T>(fn: () => T | Promise<T>): Promise<T>
}

export type Db = MockDb

export type DataSource = 'mock' | 'mysql'

/** A fresh mock database holding the seed (each call is independent — tests rely on this). */
export function createMockDb(): MockDb {
  const store = new MockStore(seedTables())
  return { kind: 'mock', store, transaction: (fn) => store.transaction(fn) }
}

export function createDb(source: string = 'mock'): Db {
  if (source === 'mock') return createMockDb()
  if (source === 'mysql') {
    throw new Error(
      'DATA_SOURCE=mysql is not implemented until Q4 (blocked on B3: MySQL connection + seeded DB). Use DATA_SOURCE=mock.',
    )
  }
  throw new Error(`Unknown DATA_SOURCE "${source}". Use "mock" (or "mysql" once Q4 lands).`)
}
