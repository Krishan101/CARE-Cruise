/** AK_PASSENGER_ACCOUNT — passenger subtype of AK_USER_ACCOUNT. PK/FK ACCOUNT_ID; PASSENGER_ID UNIQUE (1:1). */
export type PassengerAccount = {
  ACCOUNT_ID: number
  PASSENGER_ID: number
}
