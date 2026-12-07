import type { RowError, Ship } from '@care/shared/api'
import { ruleMessage } from '@care/shared/rules'
import type { Handlers } from '../../core/handler.ts'
import { notFound, structureLocked } from '../../core/errors.ts'
import type { DataContext } from '../../data/index.ts'
import { defaultLayout } from '../../data/default-layout.ts'
import { shipRepository, type ShipSummary } from './repo.ts'

/**
 * S4: ships and their structure (cabins, entertainment units, restaurants).
 * R5: once any trip references a ship, every structure write returns STRUCTURE_LOCKED.
 * Batch saves are all or nothing: one invalid row and nothing is written.
 */

function toShip(s: ShipSummary): Ship {
  return {
    shipId: s.ship.SHIP_ID,
    shipName: s.ship.SHIP_NAME,
    cabinCount: s.cabinCount,
    restaurantCount: s.restaurantCount,
    entertainmentUnitCount: s.entertainmentUnitCount,
    tripCount: s.tripCount,
    locked: s.lockingTrip !== null,
    lockedByTrip: s.lockingTrip ? { tripId: s.lockingTrip.TRIP_ID, tripName: s.lockingTrip.TRIP_NAME } : null,
  }
}

async function existingShip(data: DataContext, shipId: number): Promise<ShipSummary> {
  const s = await shipRepository(data.db).get(shipId)
  if (!s) throw notFound('Ship not found')
  return s
}

/** The ship, or 404; STRUCTURE_LOCKED (R5) when a trip references it. */
async function editableShip(data: DataContext, shipId: number): Promise<ShipSummary> {
  const s = await existingShip(data, shipId)
  if (s.lockingTrip) {
    throw structureLocked(ruleMessage('R5_STRUCTURE_LOCKED', { tripName: s.lockingTrip.TRIP_NAME, shipName: s.ship.SHIP_NAME }))
  }
  return s
}

/** UNIQUE(SHIP_ID, CABIN_NUMBER) compares like MySQL's default collation: case-insensitive. */
const cabinKey = (n: string) => n.trim().toUpperCase()

/**
 * Duplicate cabin numbers per ship, judged on the state after the save: saved cabins
 * not being updated keep their numbers, then updates and creates claim theirs in order.
 * Swapping two numbers in one save is fine; the second claimant of a number is flagged.
 */
export function findDuplicateCabins(
  saved: { stateroomId: number; cabinNumber: string }[],
  update: { stateroomId: number; cabinNumber: string }[],
  create: { cabinNumber: string }[],
): RowError[] {
  const updatedIds = new Set(update.map((u) => u.stateroomId))
  const taken = new Set(saved.filter((c) => !updatedIds.has(c.stateroomId)).map((c) => cabinKey(c.cabinNumber)))
  const errors: RowError[] = []
  const claim = (section: 'create' | 'update', index: number, cabinNumber: string) => {
    const key = cabinKey(cabinNumber)
    if (taken.has(key)) {
      errors.push({ section, index, code: 'CONFLICT', field: 'cabinNumber', message: `Cabin ${cabinNumber} is already on this ship` })
    } else taken.add(key)
  }
  update.forEach((u, i) => claim('update', i, u.cabinNumber))
  create.forEach((c, i) => claim('create', i, c.cabinNumber))
  return errors
}

export const handlers: Handlers = {
  'ships.list': async ({ data }) => (await shipRepository(data.db).list()).map(toShip),

  'ships.defaultLayout': async ({ data }) => defaultLayout(await shipRepository(data.db).layoutCatalog()),

  'ships.get': async ({ params, data }) => toShip(await existingShip(data, params.shipId)),

  /** Writes the ship only; with `fromDefaultLayout` the layout comes back as an unsaved draft (W3). */
  'ships.create': async ({ body, data }) => {
    const repo = shipRepository(data.db)
    const ship = await data.db.transaction(() => repo.create(body.shipName))
    return {
      ship: toShip((await repo.get(ship.SHIP_ID))!),
      draft: body.fromDefaultLayout ? defaultLayout(await repo.layoutCatalog()) : null,
    }
  },

  'ships.cabins.list': async ({ params, data }) => {
    await existingShip(data, params.shipId)
    return shipRepository(data.db).cabins(params.shipId)
  },

  'ships.cabins.save': async ({ params, body, data }) =>
    data.db.transaction(async () => {
      const repo = shipRepository(data.db)
      await editableShip(data, params.shipId)
      const saved = await repo.cabins(params.shipId)
      const savedIds = new Set(saved.map((c) => c.stateroomId))
      const typeIds = await repo.stateroomTypeIds()

      const rowErrors: RowError[] = []
      const checkType = (section: 'create' | 'update', index: number, typeId: number) => {
        if (!typeIds.has(typeId)) {
          rowErrors.push({ section, index, code: 'VALIDATION', field: 'stateroomTypeId', message: 'Pick a stateroom type' })
        }
      }
      body.update.forEach((u, i) => {
        if (!savedIds.has(u.stateroomId)) {
          rowErrors.push({ section: 'update', index: i, code: 'VALIDATION', field: 'stateroomId', message: 'This cabin is not on this ship' })
        }
        checkType('update', i, u.stateroomTypeId)
      })
      body.create.forEach((c, i) => checkType('create', i, c.stateroomTypeId))
      rowErrors.push(...findDuplicateCabins(saved, body.update, body.create))
      if (rowErrors.length > 0) return { saved: false as const, rowErrors }

      for (const u of body.update) await repo.updateCabin(u.stateroomId, u)
      for (const c of body.create) await repo.createCabin(params.shipId, c)
      return { saved: true as const, rows: await repo.cabins(params.shipId) }
    }),

  'ships.entertainmentUnits.list': async ({ params, data }) => {
    await existingShip(data, params.shipId)
    return shipRepository(data.db).entertainmentUnits(params.shipId)
  },

  'ships.entertainmentUnits.save': async ({ params, body, data }) =>
    data.db.transaction(async () => {
      const repo = shipRepository(data.db)
      await editableShip(data, params.shipId)
      const saved = await repo.entertainmentUnits(params.shipId)
      const entIds = await repo.entertainmentIds()

      const rowErrors: RowError[] = []
      body.update.forEach((u, i) => {
        if (!saved.some((s) => s.entertainmentId === u.entertainmentId && s.unitSeq === u.unitSeq)) {
          rowErrors.push({ section: 'update', index: i, code: 'VALIDATION', field: 'unitSeq', message: 'This unit is not on this ship' })
        }
      })
      body.create.forEach((c, i) => {
        if (!entIds.has(c.entertainmentId)) {
          rowErrors.push({ section: 'create', index: i, code: 'VALIDATION', field: 'entertainmentId', message: 'Pick an entertainment' })
        }
      })
      if (rowErrors.length > 0) return { saved: false as const, rowErrors }

      for (const u of body.update) await repo.updateEntertainmentUnit(params.shipId, u.entertainmentId, u.unitSeq, u.floorNumber)
      for (const c of body.create) await repo.createEntertainmentUnit(params.shipId, c)
      return { saved: true as const, rows: await repo.entertainmentUnits(params.shipId) }
    }),

  'ships.restaurants.list': async ({ params, data }) => {
    await existingShip(data, params.shipId)
    return shipRepository(data.db).restaurants(params.shipId)
  },

  'ships.restaurants.save': async ({ params, body, data }) =>
    data.db.transaction(async () => {
      const repo = shipRepository(data.db)
      await editableShip(data, params.shipId)
      const saved = await repo.restaurants(params.shipId)

      const rowErrors: RowError[] = []
      body.update.forEach((u, i) => {
        if (!saved.some((s) => s.restaurantId === u.restaurantId)) {
          rowErrors.push({ section: 'update', index: i, code: 'VALIDATION', field: 'restaurantId', message: 'This restaurant is not on this ship' })
        }
      })
      if (rowErrors.length > 0) return { saved: false as const, rowErrors }

      for (const u of body.update) await repo.updateRestaurant(u.restaurantId, u)
      for (const c of body.create) await repo.createRestaurant(params.shipId, c)
      return { saved: true as const, rows: await repo.restaurants(params.shipId) }
    }),
}
