/** CHAR(1) boolean flag. */
export type TF = 'T' | 'F'
export const TF_VALUES = ['T', 'F'] as const

/** AK_STATEROOM.LOCATION — order is the R8 price order. */
export const LOCATIONS = ['FORWARD', 'AFTER', 'LEFT', 'RIGHT'] as const
export type Location = (typeof LOCATIONS)[number]

/** AK_PACKAGE.PACKAGE_CATEGORY */
export const PACKAGE_CATEGORIES = ['BEVERAGE', 'INTERNET', 'DINING'] as const
export type PackageCategory = (typeof PACKAGE_CATEGORIES)[number]

/** AK_PACKAGE.PRICING_UNIT */
export const PRICING_UNITS = ['PER_NIGHT', 'PER_TRIP'] as const
export type PricingUnit = (typeof PRICING_UNITS)[number]

/** AK_RESTAURANT.CATEGORY */
export const RESTAURANT_CATEGORIES = ['BUFFET', 'SPECIALTY', 'CAFE', 'BAR'] as const
export type RestaurantCategory = (typeof RESTAURANT_CATEGORIES)[number]

/** AK_PASSENGER.GENDER */
export const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const
export type Gender = (typeof GENDERS)[number]

/** AK_USER_ACCOUNT.ACCOUNT_TYPE */
export const ACCOUNT_TYPES = ['STAFF', 'PASSENGER'] as const
export type AccountType = (typeof ACCOUNT_TYPES)[number]

/** AK_STAFF_ACCOUNT.PERMISSION_LEVEL */
export const PERMISSION_LEVELS = ['ADMIN', 'TRIPS_AND_BOOKINGS', 'BOOKINGS_ONLY'] as const
export type PermissionLevel = (typeof PERMISSION_LEVELS)[number]

/** AK_PAYMENT.PAYMENT_METHOD */
export const PAYMENT_METHODS = ['CASH', 'CREDIT', 'DEBIT', 'WALLET'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
