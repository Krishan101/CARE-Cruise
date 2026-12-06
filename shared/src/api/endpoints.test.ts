import { describe, expect, it } from 'vitest'
import { ENDPOINTS, ENDPOINTS_BY_ID, SLICES, getEndpoint, type EndpointDef } from './endpoints.ts'
import type { Access } from './roles.ts'

const all: readonly EndpointDef[] = ENDPOINTS
const rolesOf = (id: string): readonly Access[] => {
  const e = all.find((x) => x.id === id)
  if (!e) throw new Error(`no endpoint ${id}`)
  return e.roles
}
const sorted = (r: readonly Access[]) => [...r].sort()
const A_TB = ['ADMIN', 'TRIPS_AND_BOOKINGS']
const STAFF = ['ADMIN', 'BOOKINGS_ONLY', 'TRIPS_AND_BOOKINGS']

describe('endpoint table shape', () => {
  it('ids are unique', () => {
    const ids = all.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('method + path pairs are unique', () => {
    const keys = all.map((e) => `${e.method} ${e.path}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('every slice S1–S14 has at least one endpoint', () => {
    for (const s of SLICES) expect(all.some((e) => e.slice === s), s).toBe(true)
  })
  it('every endpoint has non-empty roles and an /api path', () => {
    for (const e of all) {
      expect(e.roles.length, e.id).toBeGreaterThan(0)
      expect(e.path.startsWith('/api/'), e.id).toBe(true)
    }
  })
  it('PUBLIC is only used alone, and only for login', () => {
    const pub = all.filter((e) => e.roles.includes('PUBLIC'))
    expect(pub.map((e) => e.id)).toEqual(['auth.login'])
    expect(pub[0]?.roles).toEqual(['PUBLIC'])
  })
  it('lookup by id returns the same entry', () => {
    for (const e of all) expect(ENDPOINTS_BY_ID[e.id as keyof typeof ENDPOINTS_BY_ID]).toBe(e)
    expect(getEndpoint('payments.create').path).toBe('/api/groups/:groupId/payments')
  })
  it('only auth endpoints are reachable during a forced password reset', () => {
    const allowed = all.filter((e) => e.allowDuringPasswordReset).map((e) => e.id).sort()
    expect(allowed).toEqual(['auth.changePassword', 'auth.login', 'auth.logout', 'auth.me'])
  })
})

describe('RBAC spot checks (handoff §4 + DESIGN.md decisions)', () => {
  it('staff-accounts endpoints are ADMIN only', () => {
    const ids = all.filter((e) => e.id.startsWith('staffAccounts.')).map((e) => e.id)
    expect(ids.length).toBe(3)
    for (const id of ids) expect(rolesOf(id), id).toEqual(['ADMIN'])
  })
  it('catalog writes are ADMIN only; reads are all staff', () => {
    for (const r of ['ports', 'stateroomTypes', 'entertainment', 'packages']) {
      expect(rolesOf(`${r}.create`)).toEqual(['ADMIN'])
      expect(rolesOf(`${r}.update`)).toEqual(['ADMIN'])
      expect(sorted(rolesOf(`${r}.list`))).toEqual(STAFF)
    }
  })
  it('ship structure is ADMIN only', () => {
    for (const e of all.filter((x) => x.slice === 'S4' && x.id !== 'ships.list'))
      expect(e.roles, e.id).toEqual(['ADMIN'])
  })
  it('trip create, update, segments and all pricing are A + TB', () => {
    for (const id of ['trips.create', 'trips.update', 'trips.replaceSegments', 'pricing.list', 'pricing.upsert', 'pricing.suggest'])
      expect(sorted(rolesOf(id)), id).toEqual(A_TB)
  })
  it('BOOKINGS_ONLY can read trips and itineraries', () => {
    expect(rolesOf('trips.list')).toContain('BOOKINGS_ONLY')
    expect(rolesOf('trips.get')).toContain('BOOKINGS_ONLY')
  })
  it('group, booking, package, reservation, payment and statement endpoints are all staff', () => {
    const ids = all
      .filter((e) => ['S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S14'].includes(e.slice))
      .map((e) => e.id)
    expect(ids.length).toBeGreaterThan(10)
    for (const id of ids) expect(sorted(rolesOf(id)), id).toEqual(STAFF)
  })
  it('portal endpoints are PASSENGER only, and passengers reach nothing else but auth', () => {
    for (const e of all) {
      if (e.path.startsWith('/api/portal/')) expect(e.roles, e.id).toEqual(['PASSENGER'])
      else if (e.slice !== 'S1') expect(e.roles, e.id).not.toContain('PASSENGER')
    }
  })
  it('change-password and me are open to any signed-in role', () => {
    for (const id of ['auth.changePassword', 'auth.me'])
      expect(sorted(rolesOf(id))).toEqual(['ADMIN', 'BOOKINGS_ONLY', 'PASSENGER', 'TRIPS_AND_BOOKINGS'])
  })
})
