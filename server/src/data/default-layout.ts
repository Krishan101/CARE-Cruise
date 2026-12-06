import type { DefaultLayout } from '@care/shared/api'
import type { Entertainment, Location, StateroomType } from '@care/shared/schema'

// Default ship layout (PENDING.md A1, assumed until confirmed). An editable starting
// point for a new ship: 360 cabins on decks 5–10, entertainment units, 9 venues.
// Catalog rows are matched by name so this works on any data source.

export const DEFAULT_DECKS = [5, 6, 7, 8, 9, 10] as const
/** Cabins per deck, numbered `<deck><nn>`: 01–12 forward, 13–24 after, 25–42 right, 43–60 left. */
export const CABINS_PER_DECK = 60

export const TYPE_NAMES = {
  INTERIOR: 'Interior',
  OCEAN_VIEW: 'Ocean view',
  BALCONY: 'Balcony',
  MINI_SUITE: 'Mini-suite',
  SUITE: 'Suite',
  FAMILY_BALCONY: 'Family balcony',
  ACCESSIBLE_OCEAN_VIEW: 'Accessible ocean view',
} as const

export const ENTERTAINMENT_NAMES = {
  SPA: 'Spa thermal suite',
  CLIMBING: 'Climbing wall',
  THEATRE: 'Theatre show',
  COOKING: 'Cooking class',
  CASINO: 'Casino night',
  KIDS_CLUB: 'Kids club',
} as const

type TypeName = (typeof TYPE_NAMES)[keyof typeof TYPE_NAMES]
type EntertainmentName = (typeof ENTERTAINMENT_NAMES)[keyof typeof ENTERTAINMENT_NAMES]

export function cabinLocation(n: number): Location {
  if (n <= 12) return 'FORWARD'
  if (n <= 24) return 'AFTER'
  if (n <= 42) return 'RIGHT'
  return 'LEFT'
}

/** Position within its side block (0-based), for the side cabins. */
const sideIndex = (n: number) => (n <= 42 ? n - 25 : n - 43)

export function cabinTypeName(deck: number, n: number): TypeName {
  const loc = cabinLocation(n)
  const side = loc === 'LEFT' || loc === 'RIGHT'
  const T = TYPE_NAMES
  switch (deck) {
    case 5:
      if (!side) return T.INTERIOR
      return sideIndex(n) < 2 ? T.ACCESSIBLE_OCEAN_VIEW : T.OCEAN_VIEW
    case 6:
      return side ? T.OCEAN_VIEW : T.INTERIOR
    case 7:
      if (loc === 'RIGHT') return T.BALCONY
      return loc === 'LEFT' ? T.OCEAN_VIEW : T.INTERIOR
    case 8:
      if (loc === 'FORWARD') return T.FAMILY_BALCONY
      return side ? T.BALCONY : T.INTERIOR
    case 9:
      if (loc === 'FORWARD') return T.FAMILY_BALCONY
      if (!side) return T.INTERIOR
      return sideIndex(n) < 9 ? T.MINI_SUITE : T.BALCONY
    default:
      return loc === 'FORWARD' ? T.MINI_SUITE : T.SUITE
  }
}

export const cabinNumberFor = (deck: number, n: number) => `${deck}${String(n).padStart(2, '0')}`

const ENTERTAINMENT_UNITS: { name: EntertainmentName; floor: number }[] = [
  { name: ENTERTAINMENT_NAMES.SPA, floor: 11 },
  { name: ENTERTAINMENT_NAMES.CLIMBING, floor: 12 },
  { name: ENTERTAINMENT_NAMES.THEATRE, floor: 4 },
  { name: ENTERTAINMENT_NAMES.COOKING, floor: 3 },
  { name: ENTERTAINMENT_NAMES.CASINO, floor: 4 },
  { name: ENTERTAINMENT_NAMES.KIDS_CLUB, floor: 12 },
  { name: ENTERTAINMENT_NAMES.KIDS_CLUB, floor: 5 },
]

const RESTAURANTS: DefaultLayout['restaurants'] = [
  { restaurantName: 'Horizon Buffet', category: 'BUFFET', cuisine: null, floorNumber: 11, openTime: '06:30:00', closeTime: '22:00:00', servesDesc: 'Breakfast, lunch and dinner' },
  { restaurantName: 'Trattoria Mare', category: 'SPECIALTY', cuisine: 'Italian', floorNumber: 5, openTime: '17:30:00', closeTime: '22:30:00', servesDesc: 'Dinner' },
  { restaurantName: 'Cantina Sol', category: 'SPECIALTY', cuisine: 'Mexican', floorNumber: 5, openTime: '12:00:00', closeTime: '22:00:00', servesDesc: 'Lunch and dinner' },
  { restaurantName: 'Le Salon', category: 'SPECIALTY', cuisine: 'La-carte', floorNumber: 6, openTime: '18:00:00', closeTime: '23:00:00', servesDesc: 'Dinner' },
  { restaurantName: 'Sakura', category: 'SPECIALTY', cuisine: 'Japanese', floorNumber: 6, openTime: '17:00:00', closeTime: '22:30:00', servesDesc: 'Dinner' },
  { restaurantName: 'Jade Garden', category: 'SPECIALTY', cuisine: 'Chinese', floorNumber: 4, openTime: '17:00:00', closeTime: '22:00:00', servesDesc: 'Dinner' },
  { restaurantName: 'Deck Café', category: 'CAFE', cuisine: null, floorNumber: 4, openTime: '00:00:00', closeTime: '23:59:59', servesDesc: 'Coffee, pastries and snacks, 24 hours' },
  { restaurantName: 'Compass Bar', category: 'BAR', cuisine: null, floorNumber: 4, openTime: '16:00:00', closeTime: '23:30:00', servesDesc: 'Cocktails and wine' },
  { restaurantName: 'Pool Bar', category: 'BAR', cuisine: null, floorNumber: 11, openTime: '10:00:00', closeTime: '20:00:00', servesDesc: 'Drinks and smoothies' },
]

export type LayoutCatalog = {
  stateroomTypes: readonly Pick<StateroomType, 'STATEROOM_TYPE_ID' | 'TYPE_NAME'>[]
  entertainment: readonly Pick<Entertainment, 'ENTERTAINMENT_ID' | 'ENTERTAINMENT_NAME'>[]
}

function idByName<T>(rows: readonly T[], name: (r: T) => string, id: (r: T) => number, wanted: string): number {
  const row = rows.find((r) => name(r) === wanted)
  if (!row) throw new Error(`Default layout needs catalog entry "${wanted}"`)
  return id(row)
}

/** The default layout as drafts (the `GET /api/ships/default-layout` shape). */
export function defaultLayout(catalog: LayoutCatalog): DefaultLayout {
  const typeId = (name: string) =>
    idByName(catalog.stateroomTypes, (t) => t.TYPE_NAME, (t) => t.STATEROOM_TYPE_ID, name)
  const entId = (name: string) =>
    idByName(catalog.entertainment, (e) => e.ENTERTAINMENT_NAME, (e) => e.ENTERTAINMENT_ID, name)

  const cabins: DefaultLayout['cabins'] = []
  for (const deck of DEFAULT_DECKS) {
    for (let n = 1; n <= CABINS_PER_DECK; n++) {
      cabins.push({
        deckNumber: deck,
        cabinNumber: cabinNumberFor(deck, n),
        stateroomTypeId: typeId(cabinTypeName(deck, n)),
        location: cabinLocation(n),
      })
    }
  }
  return {
    cabins,
    entertainmentUnits: ENTERTAINMENT_UNITS.map((u) => ({ entertainmentId: entId(u.name), floorNumber: u.floor })),
    restaurants: RESTAURANTS.map((r) => ({ ...r })),
  }
}
