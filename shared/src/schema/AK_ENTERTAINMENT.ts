/** AK_ENTERTAINMENT — entertainment catalog. PK ENTERTAINMENT_ID. */
export type Entertainment = {
  ENTERTAINMENT_ID: number
  ENTERTAINMENT_NAME: string
  /** money >= 0; 0 = free */
  FEE_USD: number
  /** int >= 0; null = no minimum */
  MIN_AGE: number | null
}
