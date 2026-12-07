import type { Cabin, CabinDraft, EntertainmentUnit, EntertainmentUnitDraft, Restaurant, RestaurantDraft } from '@care/shared/api'
import type { Ship as ShipRow, Trip } from '@care/shared/schema'
import type { Db } from '../../data/index.ts'
import type { LayoutCatalog } from '../../data/default-layout.ts'
import type { MockStore } from '../../data/mock/store.ts'

/** Counts and the trip that locks the ship (R5), for the list and the ship page. */
export type ShipSummary = {
  ship: ShipRow
  cabinCount: number
  restaurantCount: number
  entertainmentUnitCount: number
  tripCount: number
  /** The first trip (lowest TRIP_ID) referencing the ship; null when none (editable). */
  lockingTrip: Trip | null
}

/**
 * Ship structure data access (S4). Handlers stay data-source agnostic; Q4 adds the
 * mysql case. Writes run inside the caller's `db.transaction`.
 */
export interface ShipRepository {
  list(): Promise<ShipSummary[]>
  get(shipId: number): Promise<ShipSummary | null>
  create(shipName: string): Promise<ShipRow>
  /** Stateroom types and entertainment, for building the default layout (A1). */
  layoutCatalog(): Promise<LayoutCatalog>
  stateroomTypeIds(): Promise<Set<number>>
  entertainmentIds(): Promise<Set<number>>
  cabins(shipId: number): Promise<Cabin[]>
  createCabin(shipId: number, draft: CabinDraft): Promise<void>
  updateCabin(stateroomId: number, draft: CabinDraft): Promise<void>
  entertainmentUnits(shipId: number): Promise<EntertainmentUnit[]>
  /** Appends a unit with the next UNIT_SEQ for that entertainment on the ship. */
  createEntertainmentUnit(shipId: number, draft: EntertainmentUnitDraft): Promise<void>
  updateEntertainmentUnit(shipId: number, entertainmentId: number, unitSeq: number, floorNumber: number): Promise<void>
  restaurants(shipId: number): Promise<Restaurant[]>
  createRestaurant(shipId: number, draft: RestaurantDraft): Promise<void>
  updateRestaurant(restaurantId: number, draft: RestaurantDraft): Promise<void>
}

export function shipRepository(db: Db): ShipRepository {
  switch (db.kind) {
    case 'mock':
      return mockShipRepository(db.store)
  }
}

function mockShipRepository(store: MockStore): ShipRepository {
  // Always read `store.tables` fresh: a rollback replaces the tables object.
  const t = () => store.tables

  const summary = (ship: ShipRow): ShipSummary => {
    const trips = t().AK_TRIP.filter((r) => r.SHIP_ID === ship.SHIP_ID).sort((a, b) => a.TRIP_ID - b.TRIP_ID)
    return {
      ship: { ...ship },
      cabinCount: t().AK_STATEROOM.filter((r) => r.SHIP_ID === ship.SHIP_ID).length,
      restaurantCount: t().AK_RESTAURANT.filter((r) => r.SHIP_ID === ship.SHIP_ID).length,
      entertainmentUnitCount: t().AK_ENTERTAINMENT_UNIT.filter((r) => r.SHIP_ID === ship.SHIP_ID).length,
      tripCount: trips.length,
      lockingTrip: trips[0] ? { ...trips[0] } : null,
    }
  }

  return {
    async list() {
      return [...t().AK_SHIP].sort((a, b) => a.SHIP_NAME.localeCompare(b.SHIP_NAME)).map(summary)
    },

    async get(shipId) {
      const ship = t().AK_SHIP.find((r) => r.SHIP_ID === shipId)
      return ship ? summary(ship) : null
    },

    async create(shipName) {
      const row: ShipRow = { SHIP_ID: store.nextId('AK_SHIP'), SHIP_NAME: shipName }
      t().AK_SHIP.push(row)
      return { ...row }
    },

    async layoutCatalog() {
      return { stateroomTypes: t().AK_STATEROOM_TYPE, entertainment: t().AK_ENTERTAINMENT }
    },

    async stateroomTypeIds() {
      return new Set(t().AK_STATEROOM_TYPE.map((r) => r.STATEROOM_TYPE_ID))
    },

    async entertainmentIds() {
      return new Set(t().AK_ENTERTAINMENT.map((r) => r.ENTERTAINMENT_ID))
    },

    async cabins(shipId) {
      const typeName = new Map(t().AK_STATEROOM_TYPE.map((r) => [r.STATEROOM_TYPE_ID, r.TYPE_NAME]))
      return t()
        .AK_STATEROOM.filter((r) => r.SHIP_ID === shipId)
        .sort((a, b) => a.DECK_NUMBER - b.DECK_NUMBER || a.CABIN_NUMBER.localeCompare(b.CABIN_NUMBER, undefined, { numeric: true }))
        .map((r) => ({
          stateroomId: r.STATEROOM_ID,
          shipId: r.SHIP_ID,
          deckNumber: r.DECK_NUMBER,
          cabinNumber: r.CABIN_NUMBER,
          stateroomTypeId: r.STATEROOM_TYPE_ID,
          typeName: typeName.get(r.STATEROOM_TYPE_ID) ?? '',
          location: r.LOCATION,
        }))
    },

    async createCabin(shipId, d) {
      t().AK_STATEROOM.push({
        STATEROOM_ID: store.nextId('AK_STATEROOM'),
        SHIP_ID: shipId,
        STATEROOM_TYPE_ID: d.stateroomTypeId,
        LOCATION: d.location,
        DECK_NUMBER: d.deckNumber,
        CABIN_NUMBER: d.cabinNumber,
      })
    },

    async updateCabin(stateroomId, d) {
      const row = t().AK_STATEROOM.find((r) => r.STATEROOM_ID === stateroomId)
      if (!row) return
      row.STATEROOM_TYPE_ID = d.stateroomTypeId
      row.LOCATION = d.location
      row.DECK_NUMBER = d.deckNumber
      row.CABIN_NUMBER = d.cabinNumber
    },

    async entertainmentUnits(shipId) {
      const name = new Map(t().AK_ENTERTAINMENT.map((r) => [r.ENTERTAINMENT_ID, r.ENTERTAINMENT_NAME]))
      return t()
        .AK_ENTERTAINMENT_UNIT.filter((r) => r.SHIP_ID === shipId)
        .map((r) => ({
          entertainmentId: r.ENTERTAINMENT_ID,
          entertainmentName: name.get(r.ENTERTAINMENT_ID) ?? '',
          unitSeq: r.UNIT_SEQ,
          floorNumber: r.FLOOR_NUMBER,
        }))
        .sort((a, b) => a.entertainmentName.localeCompare(b.entertainmentName) || a.unitSeq - b.unitSeq)
    },

    async createEntertainmentUnit(shipId, d) {
      const seq = t()
        .AK_ENTERTAINMENT_UNIT.filter((r) => r.SHIP_ID === shipId && r.ENTERTAINMENT_ID === d.entertainmentId)
        .reduce((max, r) => Math.max(max, r.UNIT_SEQ), 0)
      t().AK_ENTERTAINMENT_UNIT.push({
        SHIP_ID: shipId,
        ENTERTAINMENT_ID: d.entertainmentId,
        UNIT_SEQ: seq + 1,
        FLOOR_NUMBER: d.floorNumber,
      })
    },

    async updateEntertainmentUnit(shipId, entertainmentId, unitSeq, floorNumber) {
      const row = t().AK_ENTERTAINMENT_UNIT.find(
        (r) => r.SHIP_ID === shipId && r.ENTERTAINMENT_ID === entertainmentId && r.UNIT_SEQ === unitSeq,
      )
      if (row) row.FLOOR_NUMBER = floorNumber
    },

    async restaurants(shipId) {
      return t()
        .AK_RESTAURANT.filter((r) => r.SHIP_ID === shipId)
        .sort((a, b) => a.RESTAURANT_ID - b.RESTAURANT_ID)
        .map((r) => ({
          restaurantId: r.RESTAURANT_ID,
          shipId: r.SHIP_ID,
          restaurantName: r.RESTAURANT_NAME,
          category: r.CATEGORY,
          cuisine: r.CUISINE,
          floorNumber: r.FLOOR_NUMBER,
          openTime: r.OPEN_TIME,
          closeTime: r.CLOSE_TIME,
          servesDesc: r.SERVES_DESC,
        }))
    },

    async createRestaurant(shipId, d) {
      t().AK_RESTAURANT.push({
        RESTAURANT_ID: store.nextId('AK_RESTAURANT'),
        SHIP_ID: shipId,
        ...restaurantColumns(d),
      })
    },

    async updateRestaurant(restaurantId, d) {
      const row = t().AK_RESTAURANT.find((r) => r.RESTAURANT_ID === restaurantId)
      if (row) Object.assign(row, restaurantColumns(d))
    },
  }
}

function restaurantColumns(d: RestaurantDraft) {
  return {
    RESTAURANT_NAME: d.restaurantName,
    CATEGORY: d.category,
    CUISINE: d.cuisine || null,
    FLOOR_NUMBER: d.floorNumber,
    OPEN_TIME: d.openTime,
    CLOSE_TIME: d.closeTime,
    SERVES_DESC: d.servesDesc || null,
  }
}
