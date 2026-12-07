import type { z } from 'zod'
import {
  createEntertainmentBodySchema,
  createPackageBodySchema,
  createPortBodySchema,
  createStateroomTypeBodySchema,
} from '@care/shared/api'
import type { Entertainment, Package, Port, StateroomType } from '@care/shared/api'
import { PACKAGE_CATEGORIES, PRICING_UNITS } from '@care/shared/schema'
import type { PackageCategory, PricingUnit } from '@care/shared/schema'
import { PACKAGE_MIN_AGE } from '@care/shared/rules'
import { Money } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import type { FieldDef } from './form.ts'

/** Everything the catalog tab needs to list, create and edit one catalog. */
export interface CatalogDef<Row extends Record<string, unknown>> {
  path: string
  idKey: keyof Row & string
  name: (row: Row) => string
  /** Header of the first column, which opens the row. */
  nameHeader: string
  /** Singular, lower case: "port". */
  noun: string
  createLabel: string
  emptyTitle: string
  /** Text the search box matches against. */
  searchText: (row: Row) => string
  columns: DataColumn<Row>[]
  /** Shared create schema; the form always sends every field, so it also checks edits. */
  schema: z.ZodType
  fields: FieldDef[]
  /** Soft warning for the form, if any. */
  warning?: (body: Record<string, unknown>) => string | undefined
}

const CATEGORY_LABEL: Record<PackageCategory, string> = { BEVERAGE: 'Beverage', INTERNET: 'Internet', DINING: 'Dining' }
const UNIT_LABEL: Record<PricingUnit, string> = { PER_NIGHT: 'Per night', PER_TRIP: 'Per trip' }

export const PORTS: CatalogDef<Port> = {
  path: '/api/ports',
  idKey: 'portId',
  name: (r) => r.portName,
  nameHeader: 'Port',
  noun: 'port',
  createLabel: 'New port',
  emptyTitle: 'No ports yet',
  searchText: (r) => `${r.portName} ${r.city} ${r.country}`,
  columns: [
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State or region' },
    { key: 'country', header: 'Country' },
    { key: 'nearestAirportName', header: 'Nearest airport' },
    { key: 'numParkingSpots', header: 'Parking spots', numeric: true },
  ],
  schema: createPortBodySchema,
  fields: [
    { key: 'portName', label: 'Port name', kind: 'text' },
    { key: 'streetAddress', label: 'Street address', kind: 'text' },
    { key: 'city', label: 'City', kind: 'text' },
    { key: 'state', label: 'State or region', kind: 'optionalText' },
    { key: 'country', label: 'Country', kind: 'text' },
    { key: 'postalCode', label: 'Postal code', kind: 'optionalText' },
    { key: 'nearestAirportName', label: 'Nearest airport', kind: 'text' },
    { key: 'numParkingSpots', label: 'Parking spots', kind: 'count', help: 'Enter 0 if the port has no parking.' },
  ],
}

export const STATEROOM_TYPES: CatalogDef<StateroomType> = {
  path: '/api/stateroom-types',
  idKey: 'stateroomTypeId',
  name: (r) => r.typeName,
  nameHeader: 'Stateroom type',
  noun: 'stateroom type',
  createLabel: 'New stateroom type',
  emptyTitle: 'No stateroom types yet',
  searchText: (r) => r.typeName,
  columns: [
    { key: 'sizeSqft', header: 'Size (sq ft)', numeric: true },
    { key: 'numBeds', header: 'Beds', numeric: true },
    { key: 'numBathrooms', header: 'Bathrooms', numeric: true },
    { key: 'numBalconies', header: 'Balconies', numeric: true },
  ],
  schema: createStateroomTypeBodySchema,
  fields: [
    { key: 'typeName', label: 'Type name', kind: 'text' },
    { key: 'sizeSqft', label: 'Size (sq ft)', kind: 'positiveInt' },
    { key: 'numBeds', label: 'Beds', kind: 'positiveInt', help: 'Guests aged 5 and over. Children under 5 do not use a bed.' },
    { key: 'numBathrooms', label: 'Bathrooms', kind: 'bathrooms', help: 'Halves allowed, for example 1.5.' },
    { key: 'numBalconies', label: 'Balconies', kind: 'count' },
  ],
}

export const ENTERTAINMENT: CatalogDef<Entertainment> = {
  path: '/api/entertainment',
  idKey: 'entertainmentId',
  name: (r) => r.entertainmentName,
  nameHeader: 'Entertainment',
  noun: 'entertainment type',
  createLabel: 'New entertainment type',
  emptyTitle: 'No entertainment types yet',
  searchText: (r) => r.entertainmentName,
  columns: [
    { key: 'feeUsd', header: 'Fee per guest', numeric: true, render: (r) => <Money value={r.feeUsd} /> },
    { key: 'minAge', header: 'Minimum age', numeric: true },
  ],
  schema: createEntertainmentBodySchema,
  fields: [
    { key: 'entertainmentName', label: 'Name', kind: 'text' },
    { key: 'feeUsd', label: 'Fee per guest (USD)', kind: 'money', help: 'Enter 0 if it is free.' },
    { key: 'minAge', label: 'Minimum age', kind: 'optionalAge', help: 'Leave empty for no minimum age.' },
  ],
}

export const PACKAGES: CatalogDef<Package> = {
  path: '/api/packages',
  idKey: 'packageId',
  name: (r) => r.packageName,
  nameHeader: 'Package',
  noun: 'package',
  createLabel: 'New package',
  emptyTitle: 'No packages yet',
  searchText: (r) => `${r.packageName} ${CATEGORY_LABEL[r.packageCategory]}`,
  columns: [
    { key: 'packageCategory', header: 'Category', render: (r) => CATEGORY_LABEL[r.packageCategory] },
    { key: 'pricingUnit', header: 'Priced', render: (r) => UNIT_LABEL[r.pricingUnit] },
    { key: 'priceUsd', header: 'Price per guest', numeric: true, render: (r) => <Money value={r.priceUsd} /> },
    {
      key: 'minAge',
      header: 'Minimum age',
      numeric: true,
      render: (r) => (r.minAge == null ? `${PACKAGE_MIN_AGE} (general rule)` : r.minAge),
    },
  ],
  schema: createPackageBodySchema,
  fields: [
    { key: 'packageName', label: 'Package name', kind: 'text' },
    {
      key: 'packageCategory',
      label: 'Category',
      kind: 'select',
      options: PACKAGE_CATEGORIES.map((v) => ({ value: v, label: CATEGORY_LABEL[v] })),
    },
    {
      key: 'pricingUnit',
      label: 'Pricing unit',
      kind: 'select',
      options: PRICING_UNITS.map((v) => ({ value: v, label: UNIT_LABEL[v] })),
      help: 'Per night is charged for every night of the trip.',
    },
    { key: 'priceUsd', label: 'Price per guest (USD)', kind: 'money' },
    {
      key: 'minAge',
      label: 'Minimum age',
      kind: 'optionalAge',
      help: `Leave empty to apply the general rule: guests aged ${PACKAGE_MIN_AGE} and over.`,
    },
  ],
  warning: (body) =>
    typeof body.minAge === 'number' && body.minAge < PACKAGE_MIN_AGE
      ? `Packages are sold only to guests aged ${PACKAGE_MIN_AGE} and over, so a minimum below ${PACKAGE_MIN_AGE} has no effect.`
      : undefined,
}
