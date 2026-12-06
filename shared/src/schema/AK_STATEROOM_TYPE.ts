/** AK_STATEROOM_TYPE — cabin type catalog. PK STATEROOM_TYPE_ID. */
export type StateroomType = {
  STATEROOM_TYPE_ID: number
  TYPE_NAME: string
  /** int > 0 */
  SIZE_SQFT: number
  /** int > 0; counts guests aged 5+ */
  NUM_BEDS: number
  /** decimal(2,1) > 0, e.g. 1.5 */
  NUM_BATHROOMS: number
  /** int >= 0 */
  NUM_BALCONIES: number
}
