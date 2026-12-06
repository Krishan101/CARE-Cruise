import type { z } from 'zod'
import { okResponseSchema } from './common.ts'
import {
  ADMIN_ONLY,
  ALL_STAFF,
  ANY_AUTHENTICATED,
  PASSENGER_ONLY,
  PUBLIC,
  TRIP_PLANNERS,
  type Access,
} from './roles.ts'
import { changePasswordBodySchema, loginBodySchema, meSchema } from './auth.ts'
import {
  createStaffAccountBodySchema,
  staffAccountListSchema,
  staffAccountParamsSchema,
  staffAccountSchema,
  updateStaffAccountBodySchema,
} from './staff-accounts.ts'
import {
  createEntertainmentBodySchema,
  createPackageBodySchema,
  createPortBodySchema,
  createStateroomTypeBodySchema,
  entertainmentListSchema,
  entertainmentParamsSchema,
  entertainmentSchema,
  packageListSchema,
  packageParamsSchema,
  packageSchema,
  portListSchema,
  portParamsSchema,
  portSchema,
  stateroomTypeListSchema,
  stateroomTypeParamsSchema,
  stateroomTypeSchema,
  updateEntertainmentBodySchema,
  updatePackageBodySchema,
  updatePortBodySchema,
  updateStateroomTypeBodySchema,
} from './catalogs.ts'
import {
  cabinListSchema,
  createShipBodySchema,
  createShipResponseSchema,
  defaultLayoutSchema,
  entertainmentUnitListSchema,
  restaurantListSchema,
  saveCabinsBodySchema,
  saveCabinsResponseSchema,
  saveEntertainmentUnitsBodySchema,
  saveEntertainmentUnitsResponseSchema,
  saveRestaurantsBodySchema,
  saveRestaurantsResponseSchema,
  shipListSchema,
  shipParamsSchema,
  shipSchema,
} from './ships.ts'
import {
  createTripBodySchema,
  replaceSegmentsBodySchema,
  tripDetailSchema,
  tripListSchema,
  tripParamsSchema,
  updateTripBodySchema,
} from './trips.ts'
import {
  applySuggestionBodySchema,
  applySuggestionResponseSchema,
  pricingCabinParamsSchema,
  pricingListSchema,
  pricingRowSchema,
  upsertPriceBodySchema,
} from './pricing.ts'
import { manifestSchema } from './manifest.ts'
import {
  createPassengerBodySchema,
  passengerDetailSchema,
  passengerParamsSchema,
  passengerSearchQuerySchema,
  passengerSearchResponseSchema,
  portalAccountSchema,
  setPortalAccountActiveBodySchema,
  updatePassengerBodySchema,
} from './passengers.ts'
import {
  addMemberBodySchema,
  createGroupBodySchema,
  groupListSchema,
  groupParamsSchema,
  groupWorkspaceSchema,
  setLeadBodySchema,
  updateGroupBodySchema,
} from './groups.ts'
import { availableCabinListSchema, bookCabinsBodySchema, setOccupancyBodySchema } from './bookings.ts'
import { sellPackageBodySchema } from './package-sales.ts'
import {
  addReservationGuestsBodySchema,
  createReservationBodySchema,
  reservationParamsSchema,
} from './reservations.ts'
import { createPaymentBodySchema } from './payments.ts'
import { groupStatementSchema } from './statements.ts'
import {
  portalActivitiesSchema,
  portalDiningSchema,
  portalItinerarySchema,
  portalProfileSchema,
  portalStatementSchema,
  portalTripListSchema,
  portalTripOverviewSchema,
  updatePortalProfileBodySchema,
} from './portal.ts'
import { searchQuerySchema, searchResultsSchema } from './search.ts'

export const SLICES = [
  'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14',
] as const
export type SliceId = (typeof SLICES)[number]

/** No DELETE: removal is blocked on B2. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH'

export type EndpointDef = {
  /** Stable key, `<resource>.<action>`. */
  id: string
  method: HttpMethod
  /** Express-style path under /api; params as `:name`. */
  path: string
  /** Roles allowed (handoff §4 + DESIGN.md decisions). ['PUBLIC'] = no session needed. */
  roles: readonly Access[]
  slice: SliceId
  /** Reachable while MUST_CHANGE_PASSWORD='T' (everything else is blocked). */
  allowDuringPasswordReset?: boolean
  request: { params?: z.ZodType; query?: z.ZodType; body?: z.ZodType }
  response: z.ZodType
}

const ep = <const E extends EndpointDef>(e: E): E => e

export const ENDPOINTS = [
  // --- S1 auth ---------------------------------------------------------------------
  ep({
    id: 'auth.login', method: 'POST', path: '/api/auth/login', roles: PUBLIC, slice: 'S1',
    allowDuringPasswordReset: true,
    request: { body: loginBodySchema }, response: meSchema,
  }),
  ep({
    id: 'auth.logout', method: 'POST', path: '/api/auth/logout', roles: ANY_AUTHENTICATED, slice: 'S1',
    allowDuringPasswordReset: true,
    request: {}, response: okResponseSchema,
  }),
  ep({
    id: 'auth.me', method: 'GET', path: '/api/auth/me', roles: ANY_AUTHENTICATED, slice: 'S1',
    allowDuringPasswordReset: true,
    request: {}, response: meSchema,
  }),
  ep({
    id: 'auth.changePassword', method: 'POST', path: '/api/auth/change-password', roles: ANY_AUTHENTICATED,
    slice: 'S1', allowDuringPasswordReset: true,
    request: { body: changePasswordBodySchema }, response: meSchema,
  }),

  // --- S2 staff accounts --------------------------------------------------------------
  ep({
    id: 'staffAccounts.list', method: 'GET', path: '/api/staff-accounts', roles: ADMIN_ONLY, slice: 'S2',
    request: {}, response: staffAccountListSchema,
  }),
  ep({
    id: 'staffAccounts.create', method: 'POST', path: '/api/staff-accounts', roles: ADMIN_ONLY, slice: 'S2',
    request: { body: createStaffAccountBodySchema }, response: staffAccountSchema,
  }),
  ep({
    id: 'staffAccounts.update', method: 'PATCH', path: '/api/staff-accounts/:accountId', roles: ADMIN_ONLY,
    slice: 'S2',
    request: { params: staffAccountParamsSchema, body: updateStaffAccountBodySchema }, response: staffAccountSchema,
  }),

  // --- S3 catalogs (read: all staff; write: admin) -------------------------------------------
  ep({
    id: 'ports.list', method: 'GET', path: '/api/ports', roles: ALL_STAFF, slice: 'S3',
    request: {}, response: portListSchema,
  }),
  ep({
    id: 'ports.create', method: 'POST', path: '/api/ports', roles: ADMIN_ONLY, slice: 'S3',
    request: { body: createPortBodySchema }, response: portSchema,
  }),
  ep({
    id: 'ports.update', method: 'PATCH', path: '/api/ports/:portId', roles: ADMIN_ONLY, slice: 'S3',
    request: { params: portParamsSchema, body: updatePortBodySchema }, response: portSchema,
  }),
  ep({
    id: 'stateroomTypes.list', method: 'GET', path: '/api/stateroom-types', roles: ALL_STAFF, slice: 'S3',
    request: {}, response: stateroomTypeListSchema,
  }),
  ep({
    id: 'stateroomTypes.create', method: 'POST', path: '/api/stateroom-types', roles: ADMIN_ONLY, slice: 'S3',
    request: { body: createStateroomTypeBodySchema }, response: stateroomTypeSchema,
  }),
  ep({
    id: 'stateroomTypes.update', method: 'PATCH', path: '/api/stateroom-types/:stateroomTypeId',
    roles: ADMIN_ONLY, slice: 'S3',
    request: { params: stateroomTypeParamsSchema, body: updateStateroomTypeBodySchema },
    response: stateroomTypeSchema,
  }),
  ep({
    id: 'entertainment.list', method: 'GET', path: '/api/entertainment', roles: ALL_STAFF, slice: 'S3',
    request: {}, response: entertainmentListSchema,
  }),
  ep({
    id: 'entertainment.create', method: 'POST', path: '/api/entertainment', roles: ADMIN_ONLY, slice: 'S3',
    request: { body: createEntertainmentBodySchema }, response: entertainmentSchema,
  }),
  ep({
    id: 'entertainment.update', method: 'PATCH', path: '/api/entertainment/:entertainmentId', roles: ADMIN_ONLY,
    slice: 'S3',
    request: { params: entertainmentParamsSchema, body: updateEntertainmentBodySchema },
    response: entertainmentSchema,
  }),
  ep({
    id: 'packages.list', method: 'GET', path: '/api/packages', roles: ALL_STAFF, slice: 'S3',
    request: {}, response: packageListSchema,
  }),
  ep({
    id: 'packages.create', method: 'POST', path: '/api/packages', roles: ADMIN_ONLY, slice: 'S3',
    request: { body: createPackageBodySchema }, response: packageSchema,
  }),
  ep({
    id: 'packages.update', method: 'PATCH', path: '/api/packages/:packageId', roles: ADMIN_ONLY, slice: 'S3',
    request: { params: packageParamsSchema, body: updatePackageBodySchema }, response: packageSchema,
  }),

  // --- S4 ships + structure (admin; list also for trip planners picking a ship) --------------
  ep({
    id: 'ships.list', method: 'GET', path: '/api/ships', roles: TRIP_PLANNERS, slice: 'S4',
    request: {}, response: shipListSchema,
  }),
  // Register before /api/ships/:shipId.
  ep({
    id: 'ships.defaultLayout', method: 'GET', path: '/api/ships/default-layout', roles: ADMIN_ONLY, slice: 'S4',
    request: {}, response: defaultLayoutSchema,
  }),
  ep({
    id: 'ships.get', method: 'GET', path: '/api/ships/:shipId', roles: ADMIN_ONLY, slice: 'S4',
    request: { params: shipParamsSchema }, response: shipSchema,
  }),
  ep({
    id: 'ships.create', method: 'POST', path: '/api/ships', roles: ADMIN_ONLY, slice: 'S4',
    request: { body: createShipBodySchema }, response: createShipResponseSchema,
  }),
  ep({
    id: 'ships.cabins.list', method: 'GET', path: '/api/ships/:shipId/cabins', roles: ADMIN_ONLY, slice: 'S4',
    request: { params: shipParamsSchema }, response: cabinListSchema,
  }),
  ep({
    id: 'ships.cabins.save', method: 'POST', path: '/api/ships/:shipId/cabins/batch', roles: ADMIN_ONLY,
    slice: 'S4',
    request: { params: shipParamsSchema, body: saveCabinsBodySchema }, response: saveCabinsResponseSchema,
  }),
  ep({
    id: 'ships.entertainmentUnits.list', method: 'GET', path: '/api/ships/:shipId/entertainment-units',
    roles: ADMIN_ONLY, slice: 'S4',
    request: { params: shipParamsSchema }, response: entertainmentUnitListSchema,
  }),
  ep({
    id: 'ships.entertainmentUnits.save', method: 'POST', path: '/api/ships/:shipId/entertainment-units/batch',
    roles: ADMIN_ONLY, slice: 'S4',
    request: { params: shipParamsSchema, body: saveEntertainmentUnitsBodySchema },
    response: saveEntertainmentUnitsResponseSchema,
  }),
  ep({
    id: 'ships.restaurants.list', method: 'GET', path: '/api/ships/:shipId/restaurants', roles: ADMIN_ONLY,
    slice: 'S4',
    request: { params: shipParamsSchema }, response: restaurantListSchema,
  }),
  ep({
    id: 'ships.restaurants.save', method: 'POST', path: '/api/ships/:shipId/restaurants/batch',
    roles: ADMIN_ONLY, slice: 'S4',
    request: { params: shipParamsSchema, body: saveRestaurantsBodySchema }, response: saveRestaurantsResponseSchema,
  }),

  // --- S5 trips + itinerary (read: all staff; write: A, TB) -------------------------------------
  ep({
    id: 'trips.list', method: 'GET', path: '/api/trips', roles: ALL_STAFF, slice: 'S5',
    request: {}, response: tripListSchema,
  }),
  ep({
    id: 'trips.get', method: 'GET', path: '/api/trips/:tripId', roles: ALL_STAFF, slice: 'S5',
    request: { params: tripParamsSchema }, response: tripDetailSchema,
  }),
  ep({
    id: 'trips.create', method: 'POST', path: '/api/trips', roles: TRIP_PLANNERS, slice: 'S5',
    request: { body: createTripBodySchema }, response: tripDetailSchema,
  }),
  ep({
    id: 'trips.update', method: 'PATCH', path: '/api/trips/:tripId', roles: TRIP_PLANNERS, slice: 'S5',
    request: { params: tripParamsSchema, body: updateTripBodySchema }, response: tripDetailSchema,
  }),
  ep({
    id: 'trips.replaceSegments', method: 'PUT', path: '/api/trips/:tripId/segments', roles: TRIP_PLANNERS,
    slice: 'S5',
    request: { params: tripParamsSchema, body: replaceSegmentsBodySchema }, response: tripDetailSchema,
  }),

  // --- S6 pricing (A, TB) -------------------------------------------------------------------------
  ep({
    id: 'pricing.list', method: 'GET', path: '/api/trips/:tripId/pricing', roles: TRIP_PLANNERS, slice: 'S6',
    request: { params: tripParamsSchema }, response: pricingListSchema,
  }),
  ep({
    id: 'pricing.upsert', method: 'PUT', path: '/api/trips/:tripId/pricing/:stateroomId', roles: TRIP_PLANNERS,
    slice: 'S6',
    request: { params: pricingCabinParamsSchema, body: upsertPriceBodySchema }, response: pricingRowSchema,
  }),
  ep({
    id: 'pricing.suggest', method: 'POST', path: '/api/trips/:tripId/pricing/suggest', roles: TRIP_PLANNERS,
    slice: 'S6',
    request: { params: tripParamsSchema, body: applySuggestionBodySchema }, response: applySuggestionResponseSchema,
  }),

  // --- S7 passengers (all staff) ----------------------------------------------------------------------
  ep({
    id: 'passengers.search', method: 'GET', path: '/api/passengers', roles: ALL_STAFF, slice: 'S7',
    request: { query: passengerSearchQuerySchema }, response: passengerSearchResponseSchema,
  }),
  ep({
    id: 'passengers.create', method: 'POST', path: '/api/passengers', roles: ALL_STAFF, slice: 'S7',
    request: { body: createPassengerBodySchema }, response: passengerDetailSchema,
  }),
  ep({
    id: 'passengers.get', method: 'GET', path: '/api/passengers/:passengerId', roles: ALL_STAFF, slice: 'S7',
    request: { params: passengerParamsSchema }, response: passengerDetailSchema,
  }),
  ep({
    id: 'passengers.update', method: 'PATCH', path: '/api/passengers/:passengerId', roles: ALL_STAFF, slice: 'S7',
    request: { params: passengerParamsSchema, body: updatePassengerBodySchema }, response: passengerDetailSchema,
  }),
  ep({
    id: 'passengers.createAccount', method: 'POST', path: '/api/passengers/:passengerId/account',
    roles: ALL_STAFF, slice: 'S7',
    request: { params: passengerParamsSchema }, response: portalAccountSchema,
  }),
  ep({
    id: 'passengers.setAccountActive', method: 'PATCH', path: '/api/passengers/:passengerId/account',
    roles: ALL_STAFF, slice: 'S7',
    request: { params: passengerParamsSchema, body: setPortalAccountActiveBodySchema },
    response: portalAccountSchema,
  }),

  // --- S8 groups (all staff) ------------------------------------------------------------------------------
  ep({
    id: 'groups.list', method: 'GET', path: '/api/trips/:tripId/groups', roles: ALL_STAFF, slice: 'S8',
    request: { params: tripParamsSchema }, response: groupListSchema,
  }),
  ep({
    id: 'groups.create', method: 'POST', path: '/api/trips/:tripId/groups', roles: ALL_STAFF, slice: 'S8',
    request: { params: tripParamsSchema, body: createGroupBodySchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'groups.get', method: 'GET', path: '/api/groups/:groupId', roles: ALL_STAFF, slice: 'S8',
    request: { params: groupParamsSchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'groups.update', method: 'PATCH', path: '/api/groups/:groupId', roles: ALL_STAFF, slice: 'S8',
    request: { params: groupParamsSchema, body: updateGroupBodySchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'groups.addMember', method: 'POST', path: '/api/groups/:groupId/members', roles: ALL_STAFF, slice: 'S8',
    request: { params: groupParamsSchema, body: addMemberBodySchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'groups.setLead', method: 'PUT', path: '/api/groups/:groupId/lead', roles: ALL_STAFF, slice: 'S8',
    request: { params: groupParamsSchema, body: setLeadBodySchema }, response: groupWorkspaceSchema,
  }),

  // --- S9 bookings + occupancy + manifest (all staff) ------------------------------------------------------
  ep({
    id: 'manifest.get', method: 'GET', path: '/api/trips/:tripId/manifest', roles: ALL_STAFF, slice: 'S9',
    request: { params: tripParamsSchema }, response: manifestSchema,
  }),
  ep({
    id: 'bookings.availableCabins', method: 'GET', path: '/api/groups/:groupId/available-cabins',
    roles: ALL_STAFF, slice: 'S9',
    request: { params: groupParamsSchema }, response: availableCabinListSchema,
  }),
  ep({
    id: 'bookings.book', method: 'POST', path: '/api/groups/:groupId/cabins', roles: ALL_STAFF, slice: 'S9',
    request: { params: groupParamsSchema, body: bookCabinsBodySchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'bookings.setOccupancy', method: 'PUT', path: '/api/groups/:groupId/occupancy', roles: ALL_STAFF,
    slice: 'S9',
    request: { params: groupParamsSchema, body: setOccupancyBodySchema }, response: groupWorkspaceSchema,
  }),

  // --- S10 package sales -----------------------------------------------------------------------------------
  ep({
    id: 'packageSales.sell', method: 'POST', path: '/api/groups/:groupId/packages', roles: ALL_STAFF,
    slice: 'S10',
    request: { params: groupParamsSchema, body: sellPackageBodySchema }, response: groupWorkspaceSchema,
  }),

  // --- S11 reservations -------------------------------------------------------------------------------------
  ep({
    id: 'reservations.create', method: 'POST', path: '/api/groups/:groupId/reservations', roles: ALL_STAFF,
    slice: 'S11',
    request: { params: groupParamsSchema, body: createReservationBodySchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'reservations.addGuests', method: 'POST', path: '/api/groups/:groupId/reservations/:reservationId/guests',
    roles: ALL_STAFF, slice: 'S11',
    request: { params: reservationParamsSchema, body: addReservationGuestsBodySchema },
    response: groupWorkspaceSchema,
  }),
  // TODO(B1): 'reservations.checkIn' endpoint slot — define once the schema stores check-ins.

  // --- S12 payments + statement --------------------------------------------------------------------------------
  ep({
    id: 'payments.create', method: 'POST', path: '/api/groups/:groupId/payments', roles: ALL_STAFF, slice: 'S12',
    request: { params: groupParamsSchema, body: createPaymentBodySchema }, response: groupWorkspaceSchema,
  }),
  ep({
    id: 'statements.get', method: 'GET', path: '/api/groups/:groupId/statement', roles: ALL_STAFF, slice: 'S12',
    request: { params: groupParamsSchema }, response: groupStatementSchema,
  }),

  // --- S13 passenger portal (own data only) --------------------------------------------------------------------
  ep({
    id: 'portal.trips', method: 'GET', path: '/api/portal/trips', roles: PASSENGER_ONLY, slice: 'S13',
    request: {}, response: portalTripListSchema,
  }),
  ep({
    id: 'portal.overview', method: 'GET', path: '/api/portal/trips/:tripId', roles: PASSENGER_ONLY, slice: 'S13',
    request: { params: tripParamsSchema }, response: portalTripOverviewSchema,
  }),
  ep({
    id: 'portal.itinerary', method: 'GET', path: '/api/portal/trips/:tripId/itinerary', roles: PASSENGER_ONLY,
    slice: 'S13',
    request: { params: tripParamsSchema }, response: portalItinerarySchema,
  }),
  ep({
    id: 'portal.dining', method: 'GET', path: '/api/portal/trips/:tripId/dining', roles: PASSENGER_ONLY,
    slice: 'S13',
    request: { params: tripParamsSchema }, response: portalDiningSchema,
  }),
  ep({
    id: 'portal.activities', method: 'GET', path: '/api/portal/trips/:tripId/activities', roles: PASSENGER_ONLY,
    slice: 'S13',
    request: { params: tripParamsSchema }, response: portalActivitiesSchema,
  }),
  ep({
    id: 'portal.statement', method: 'GET', path: '/api/portal/trips/:tripId/statement', roles: PASSENGER_ONLY,
    slice: 'S13',
    request: { params: tripParamsSchema }, response: portalStatementSchema,
  }),
  ep({
    id: 'portal.profile.get', method: 'GET', path: '/api/portal/profile', roles: PASSENGER_ONLY, slice: 'S13',
    request: {}, response: portalProfileSchema,
  }),
  ep({
    id: 'portal.profile.update', method: 'PATCH', path: '/api/portal/profile', roles: PASSENGER_ONLY,
    slice: 'S13',
    request: { body: updatePortalProfileBodySchema }, response: portalProfileSchema,
  }),

  // --- S14 search ------------------------------------------------------------------------------------------------
  ep({
    id: 'search', method: 'GET', path: '/api/search', roles: ALL_STAFF, slice: 'S14',
    request: { query: searchQuerySchema }, response: searchResultsSchema,
  }),
] as const

export type Endpoint = (typeof ENDPOINTS)[number]
export type EndpointId = Endpoint['id']
export type EndpointOf<Id extends EndpointId> = Extract<Endpoint, { id: Id }>

export const ENDPOINTS_BY_ID = Object.fromEntries(ENDPOINTS.map((e) => [e.id, e])) as {
  [Id in EndpointId]: EndpointOf<Id>
}

export function getEndpoint<Id extends EndpointId>(id: Id): EndpointOf<Id> {
  return ENDPOINTS_BY_ID[id]
}
