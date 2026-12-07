import type {
  CreateEntertainmentBody,
  CreatePackageBody,
  CreatePortBody,
  CreateStateroomTypeBody,
  Entertainment as EntertainmentDto,
  Package as PackageDto,
  Port as PortDto,
  StateroomType as StateroomTypeDto,
} from '@care/shared/api'
import type { Entertainment, Package, Port, StateroomType } from '@care/shared/schema'
import { notFound } from '../../core/errors.ts'
import type { Handlers } from '../../core/handler.ts'
import { catalogTable, type CatalogTableName, type CatalogValues } from './repo.ts'

// CHECK domains and ranges (lengths, > 0, >= 0, decimals, enums) are enforced by the
// endpoint's Zod schemas before a handler runs; a failure answers 400 VALIDATION with `field`.

/** Request field to column, for every writable field of a catalog. */
type FieldMap<Body, K extends CatalogTableName> = { [F in keyof Body]-?: keyof CatalogValues<K> }

const PORT_FIELDS: FieldMap<CreatePortBody, 'AK_PORT'> = {
  portName: 'PORT_NAME',
  streetAddress: 'STREET_ADDRESS',
  city: 'CITY',
  state: 'STATE',
  country: 'COUNTRY',
  postalCode: 'POSTAL_CODE',
  nearestAirportName: 'NEAREST_AIRPORT_NAME',
  numParkingSpots: 'NUM_PARKING_SPOTS',
}

const STATEROOM_TYPE_FIELDS: FieldMap<CreateStateroomTypeBody, 'AK_STATEROOM_TYPE'> = {
  typeName: 'TYPE_NAME',
  sizeSqft: 'SIZE_SQFT',
  numBeds: 'NUM_BEDS',
  numBathrooms: 'NUM_BATHROOMS',
  numBalconies: 'NUM_BALCONIES',
}

const ENTERTAINMENT_FIELDS: FieldMap<CreateEntertainmentBody, 'AK_ENTERTAINMENT'> = {
  entertainmentName: 'ENTERTAINMENT_NAME',
  feeUsd: 'FEE_USD',
  minAge: 'MIN_AGE',
}

const PACKAGE_FIELDS: FieldMap<CreatePackageBody, 'AK_PACKAGE'> = {
  packageName: 'PACKAGE_NAME',
  packageCategory: 'PACKAGE_CATEGORY',
  pricingUnit: 'PRICING_UNIT',
  priceUsd: 'PRICE_USD',
  minAge: 'MIN_AGE',
}

/**
 * Body to columns. `create` fills every column (absent optional fields become NULL);
 * `patch` carries only the fields sent. A blank optional text (state, postal code) is stored as NULL.
 */
function toColumns<T>(fields: Record<string, string>, body: object, mode: 'create' | 'patch'): T {
  const values = body as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const [field, column] of Object.entries(fields)) {
    const value = values[field]
    if (value === undefined && mode === 'patch') continue
    out[column] = value === undefined || value === '' ? null : value
  }
  return out as T
}

const byName =
  <T>(name: (r: T) => string) =>
  (a: T, b: T) =>
    name(a).localeCompare(name(b))

const toPort = (r: Port): PortDto => ({
  portId: r.PORT_ID,
  portName: r.PORT_NAME,
  streetAddress: r.STREET_ADDRESS,
  city: r.CITY,
  state: r.STATE,
  country: r.COUNTRY,
  postalCode: r.POSTAL_CODE,
  nearestAirportName: r.NEAREST_AIRPORT_NAME,
  numParkingSpots: r.NUM_PARKING_SPOTS,
})

const toStateroomType = (r: StateroomType): StateroomTypeDto => ({
  stateroomTypeId: r.STATEROOM_TYPE_ID,
  typeName: r.TYPE_NAME,
  sizeSqft: r.SIZE_SQFT,
  numBeds: r.NUM_BEDS,
  numBathrooms: r.NUM_BATHROOMS,
  numBalconies: r.NUM_BALCONIES,
})

const toEntertainment = (r: Entertainment): EntertainmentDto => ({
  entertainmentId: r.ENTERTAINMENT_ID,
  entertainmentName: r.ENTERTAINMENT_NAME,
  feeUsd: r.FEE_USD,
  minAge: r.MIN_AGE,
})

const toPackage = (r: Package): PackageDto => ({
  packageId: r.PACKAGE_ID,
  packageName: r.PACKAGE_NAME,
  packageCategory: r.PACKAGE_CATEGORY,
  pricingUnit: r.PRICING_UNIT,
  priceUsd: r.PRICE_USD,
  minAge: r.MIN_AGE,
})

/** S3: ports, stateroom types, entertainment and packages. Lists are sorted by name. No delete (B2). */
export const handlers: Handlers = {
  // Read by every staff role: the S5 itinerary editor picks ports from this list.
  'ports.list': async ({ data }) =>
    (await catalogTable(data.db, 'AK_PORT').list()).sort(byName((r) => r.PORT_NAME)).map(toPort),
  'ports.create': async ({ body, data }) =>
    toPort(await catalogTable(data.db, 'AK_PORT').create(toColumns(PORT_FIELDS, body, 'create'))),
  'ports.update': async ({ params, body, data }) => {
    const row = await catalogTable(data.db, 'AK_PORT').update(params.portId, toColumns(PORT_FIELDS, body, 'patch'))
    if (!row) throw notFound('Port not found')
    return toPort(row)
  },

  'stateroomTypes.list': async ({ data }) =>
    (await catalogTable(data.db, 'AK_STATEROOM_TYPE').list()).sort(byName((r) => r.TYPE_NAME)).map(toStateroomType),
  'stateroomTypes.create': async ({ body, data }) =>
    toStateroomType(
      await catalogTable(data.db, 'AK_STATEROOM_TYPE').create(
        toColumns(STATEROOM_TYPE_FIELDS, body, 'create'),
      ),
    ),
  'stateroomTypes.update': async ({ params, body, data }) => {
    const row = await catalogTable(data.db, 'AK_STATEROOM_TYPE').update(
      params.stateroomTypeId,
      toColumns(STATEROOM_TYPE_FIELDS, body, 'patch'),
    )
    if (!row) throw notFound('Stateroom type not found')
    return toStateroomType(row)
  },

  'entertainment.list': async ({ data }) =>
    (await catalogTable(data.db, 'AK_ENTERTAINMENT').list())
      .sort(byName((r) => r.ENTERTAINMENT_NAME))
      .map(toEntertainment),
  'entertainment.create': async ({ body, data }) =>
    toEntertainment(
      await catalogTable(data.db, 'AK_ENTERTAINMENT').create(
        toColumns(ENTERTAINMENT_FIELDS, body, 'create'),
      ),
    ),
  'entertainment.update': async ({ params, body, data }) => {
    const row = await catalogTable(data.db, 'AK_ENTERTAINMENT').update(
      params.entertainmentId,
      toColumns(ENTERTAINMENT_FIELDS, body, 'patch'),
    )
    if (!row) throw notFound('Entertainment type not found')
    return toEntertainment(row)
  },

  'packages.list': async ({ data }) =>
    (await catalogTable(data.db, 'AK_PACKAGE').list()).sort(byName((r) => r.PACKAGE_NAME)).map(toPackage),
  'packages.create': async ({ body, data }) =>
    toPackage(
      await catalogTable(data.db, 'AK_PACKAGE').create(toColumns(PACKAGE_FIELDS, body, 'create')),
    ),
  'packages.update': async ({ params, body, data }) => {
    const row = await catalogTable(data.db, 'AK_PACKAGE').update(params.packageId, toColumns(PACKAGE_FIELDS, body, 'patch'))
    if (!row) throw notFound('Package not found')
    return toPackage(row)
  },
}
