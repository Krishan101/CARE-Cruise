import { useState } from 'react'
import type { RowError } from '@care/shared/api'

/**
 * Draft model for the ship tabs (DESIGN signed-off decision 3): edits and new rows
 * stay in the browser until one Save. Only unsaved new rows can be removed (decision 2).
 */
export interface DraftRow<V> {
  key: string
  /** The saved values; null for a new row. */
  original: V | null
  values: V
}

export type RowStatus = 'new' | 'changed' | 'saved'

const same = <V>(a: V, b: V) => JSON.stringify(a) === JSON.stringify(b)

export function rowStatus<V>(row: DraftRow<V>): RowStatus {
  if (row.original === null) return 'new'
  return same(row.original, row.values) ? 'saved' : 'changed'
}

let nextKey = 0
const newKey = () => `new-${++nextKey}`

export interface Draft<V> {
  rows: DraftRow<V>[]
  /** New and changed rows. */
  changes: number
  /** Error from the last save attempt, per row key (cleared when the row is edited). */
  serverErrors: Record<string, string>
  update: (key: string, patch: Partial<V>) => void
  /** New rows go first so they are on the first page of the table. */
  add: (values: V[]) => void
  removeNew: (key: string) => void
  discard: () => void
  /** Splits the draft into the batch body arrays, remembering which row each index came from. */
  toBatch: <C, U>(toCreate: (v: V) => C, toUpdate: (v: V) => U) => { create: C[]; update: U[]; keys: { create: string[]; update: string[] } }
  setServerErrors: (errors: RowError[], keys: { create: string[]; update: string[] }) => void
}

/**
 * Holds one tab's draft. Resets to the saved rows whenever they change (first load, after
 * a save). `seed` rows (the default layout for a new ship) are added once, on first load.
 */
export function useDraft<S, V>(saved: S[] | undefined, toValues: (s: S) => V, keyOf: (s: S) => string, seed: V[]): Draft<V> {
  const [base, setBase] = useState<S[] | undefined>(undefined)
  const [rows, setRows] = useState<DraftRow<V>[]>([])
  const [serverErrors, setErrors] = useState<Record<string, string>>({})
  const [isSeedPending, setSeedPending] = useState(seed.length > 0)

  const fromSaved = (list: S[]): DraftRow<V>[] =>
    list.map((s) => {
      const v = toValues(s)
      return { key: keyOf(s), original: v, values: v }
    })

  if (saved !== base) {
    setBase(saved)
    if (saved) {
      const seedRows = isSeedPending ? seed.map((v) => ({ key: newKey(), original: null, values: v })) : []
      setSeedPending(false)
      setRows([...seedRows, ...fromSaved(saved)])
      setErrors({})
    }
  }

  return {
    rows,
    changes: rows.filter((r) => rowStatus(r) !== 'saved').length,
    serverErrors,
    update: (key, patch) => {
      setRows((rs) => rs.map((r) => (r.key === key ? { ...r, values: { ...r.values, ...patch } } : r)))
      setErrors((errs) => {
        const next = { ...errs }
        delete next[key]
        return next
      })
    },
    add: (values) => setRows((rs) => [...values.map((v) => ({ key: newKey(), original: null, values: v })), ...rs]),
    removeNew: (key) => setRows((rs) => rs.filter((r) => r.key !== key || r.original !== null)),
    discard: () => {
      setRows(saved ? fromSaved(saved) : [])
      setErrors({})
    },
    toBatch: (toCreate, toUpdate) => {
      const out = { create: [] as ReturnType<typeof toCreate>[], update: [] as ReturnType<typeof toUpdate>[], keys: { create: [] as string[], update: [] as string[] } }
      for (const r of rows) {
        const status = rowStatus(r)
        if (status === 'new') {
          out.create.push(toCreate(r.values))
          out.keys.create.push(r.key)
        } else if (status === 'changed') {
          out.update.push(toUpdate(r.values))
          out.keys.update.push(r.key)
        }
      }
      return out
    },
    setServerErrors: (errors, keys) => {
      const map: Record<string, string> = {}
      for (const e of errors) {
        const key = keys[e.section][e.index]
        if (key && !map[key]) map[key] = e.message
      }
      setErrors(map)
    },
  }
}

/** `Save 3 changes`, `Save 1 change`. */
export const saveLabel = (n: number) => (n === 1 ? 'Save 1 change' : `Save ${n} changes`)

/** A whole number above zero typed in a cell, or null. */
export function positiveInt(text: string): number | null {
  const t = text.trim()
  if (!/^\d+$/.test(t)) return null
  const n = Number(t)
  return n > 0 ? n : null
}

/** Moves focus up or down a column of cell inputs (spreadsheet keys: arrows and Enter). */
export function moveBetweenCells(e: { key: string; shiftKey: boolean; preventDefault: () => void }, table: string, row: number, column: string) {
  const down = e.key === 'ArrowDown' || (e.key === 'Enter' && !e.shiftKey)
  const up = e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey)
  if (!down && !up) return
  const target = document.querySelector<HTMLInputElement>(`input[name="${cellName(table, down ? row + 1 : row - 1, column)}"]`)
  if (target) {
    e.preventDefault()
    target.focus()
    target.select()
  }
}

export const cellName = (table: string, row: number, column: string) => `${table}-${row}-${column}`
