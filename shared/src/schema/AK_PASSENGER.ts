import type { Gender } from './enums.ts'

/** AK_PASSENGER — a person who travels. PK PASSENGER_ID; EMAIL and PHONE UNIQUE. */
export type Passenger = {
  PASSENGER_ID: number
  FIRST_NAME: string
  LAST_NAME: string
  /** ISO date YYYY-MM-DD */
  DATE_OF_BIRTH: string
  GENDER: Gender
  NATIONALITY: string
  /** matches EMAIL_PATTERN */
  EMAIL: string
  /** matches PHONE_PATTERN */
  PHONE: string
  STREET_ADDRESS: string
  CITY: string
  STATE: string | null
  COUNTRY: string
  POSTAL_CODE: string | null
}
