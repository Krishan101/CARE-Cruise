import type { StatementInput } from '@care/shared/rules'
import type { Db } from './db.ts'
import { mockStatementRepository } from './mock/statements.ts'

/**
 * Gathers what `groupStatement()` needs for one group (handoff §8). Shared by the group
 * workspace balance (S8), the statement (S12) and the portal (S13).
 */
export interface StatementRepository {
  /** Null when the group doesn't exist. Throws if the group's trip has no start/end yet. */
  inputFor(groupId: number): Promise<StatementInput | null>
}

export function statementRepository(db: Db): StatementRepository {
  switch (db.kind) {
    case 'mock':
      return mockStatementRepository(db.store)
  }
}
