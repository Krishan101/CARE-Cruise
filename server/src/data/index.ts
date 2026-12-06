import { accountRepository, type AccountRepository } from './accounts.ts'
import type { Db } from './db.ts'
import { statementRepository, type StatementRepository } from './statements.ts'
import { tripRepository, type TripRepository } from './trips.ts'

export type { Db, MockDb, DataSource } from './db.ts'
export { createDb, createMockDb } from './db.ts'
export type { AccountProfile, AccountRepository } from './accounts.ts'
export type { TripRepository, TripWithSegments } from './trips.ts'
export type { StatementRepository } from './statements.ts'

/** Core repositories. Slices add their own in `modules/<m>/repo.ts` (same `switch (db.kind)` pattern). */
export type Repositories = {
  accounts: AccountRepository
  trips: TripRepository
  statements: StatementRepository
}

/** What every handler gets: the raw data source (for module repos + transactions) and core repos. */
export type DataContext = { db: Db; repos: Repositories }

export function createDataContext(db: Db): DataContext {
  return {
    db,
    repos: {
      accounts: accountRepository(db),
      trips: tripRepository(db),
      statements: statementRepository(db),
    },
  }
}
