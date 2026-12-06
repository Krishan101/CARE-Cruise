import type { PackageCategory, PricingUnit } from './enums.ts'

/** AK_PACKAGE — purchasable package catalog. PK PACKAGE_ID. */
export type Package = {
  PACKAGE_ID: number
  PACKAGE_NAME: string
  PACKAGE_CATEGORY: PackageCategory
  PRICING_UNIT: PricingUnit
  /** money >= 0, per guest */
  PRICE_USD: number
  /** int >= 0; null = general 5+ rule */
  MIN_AGE: number | null
}
