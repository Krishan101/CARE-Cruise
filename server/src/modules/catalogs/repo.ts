import type { Entertainment, Package, Port, StateroomType } from '@care/shared/schema'
import type { Db } from '../../data/index.ts'
import type { MockStore } from '../../data/mock/store.ts'

/** The four global catalogs and the surrogate key of each. */
type CatalogRows = {
  AK_PORT: Port
  AK_STATEROOM_TYPE: StateroomType
  AK_ENTERTAINMENT: Entertainment
  AK_PACKAGE: Package
}
export type CatalogTableName = keyof CatalogRows

const ID_COLUMN = {
  AK_PORT: 'PORT_ID',
  AK_STATEROOM_TYPE: 'STATEROOM_TYPE_ID',
  AK_ENTERTAINMENT: 'ENTERTAINMENT_ID',
  AK_PACKAGE: 'PACKAGE_ID',
} as const satisfies { [K in CatalogTableName]: keyof CatalogRows[K] }

type IdColumn<K extends CatalogTableName> = (typeof ID_COLUMN)[K]
/** Every column except the surrogate key. */
export type CatalogValues<K extends CatalogTableName> = Omit<CatalogRows[K], IdColumn<K>>

/** List, create and update for one catalog table. No delete (B2). */
export interface CatalogTable<K extends CatalogTableName> {
  list(): Promise<CatalogRows[K][]>
  create(values: CatalogValues<K>): Promise<CatalogRows[K]>
  /** Null when no row has this id. */
  update(id: number, patch: Partial<CatalogValues<K>>): Promise<CatalogRows[K] | null>
}

export function catalogTable<K extends CatalogTableName>(db: Db, table: K): CatalogTable<K> {
  switch (db.kind) {
    case 'mock':
      return mockCatalogTable(db, table)
  }
}

function mockCatalogTable<K extends CatalogTableName>(db: Db, table: K): CatalogTable<K> {
  const idColumn = ID_COLUMN[table]
  // Read the table fresh on every call: a rollback replaces the tables object.
  const rows = (store: MockStore) => store.tables[table] as CatalogRows[K][]
  const idOf = (row: CatalogRows[K]) => (row as Record<string, unknown>)[idColumn] as number

  return {
    async list() {
      return rows(db.store).map((r) => ({ ...r }))
    },
    create(values) {
      return db.transaction(() => {
        const row = { ...values, [idColumn]: db.store.nextId(table) } as unknown as CatalogRows[K]
        rows(db.store).push(row)
        return { ...row }
      })
    },
    update(id, patch) {
      return db.transaction(() => {
        const row = rows(db.store).find((r) => idOf(r) === id)
        if (!row) return null
        Object.assign(row, patch)
        return { ...row }
      })
    },
  }
}
