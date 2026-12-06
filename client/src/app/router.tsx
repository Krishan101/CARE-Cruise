import type { ReactNode } from 'react'
import { Navigate, createBrowserRouter } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { ChangePasswordPage, LoginPage } from '../features/auth/index.tsx'
import { StaffAccountsPage } from '../features/accounts/index.tsx'
import { CatalogPage } from '../features/catalogs/index.tsx'
import { FleetPage, ShipPage } from '../features/fleet/index.tsx'
import { GroupsPage } from '../features/groups/index.tsx'
import { ManifestPage } from '../features/manifest/index.tsx'
import { PassengerPage, PassengersPage } from '../features/passengers/index.tsx'
import {
  PortalAccountPage,
  PortalActivitiesPage,
  PortalDiningPage,
  PortalHomePage,
  PortalItineraryPage,
  PortalStatementPage,
  PortalTripPage,
} from '../features/portal/index.tsx'
import { PricingPage } from '../features/pricing/index.tsx'
import { ItineraryPage, TripsPage } from '../features/trips/index.tsx'
import { DevUiPage, DevWorkspacePage } from './DevUiPage.tsx'
import { GroupWorkspacePage } from './GroupWorkspace.tsx'
import { RequireAuth, RequireRole } from './guards.tsx'
import { ADMIN_ONLY, ALL_STAFF, PASSENGER_ONLY, TRIP_PLANNERS } from './nav.ts'
import { PortalLayout } from './PortalLayout.tsx'
import { HomeRedirect, RequireIdParams } from './StaffHome.tsx'
import { StaffLayout } from './StaffLayout.tsx'
import { ForbiddenPage, NotFoundPage } from './StatusPages.tsx'

const ids = (names: string[], el: ReactNode) => <RequireIdParams names={names}>{el}</RequireIdParams>
const admin = (el: ReactNode) => <RequireRole roles={ADMIN_ONLY}>{el}</RequireRole>

/** Staff console routes (DESIGN.md §Screens). Parent gate: any staff role. */
const staffRoutes: RouteObject[] = [
  { path: 'trips', element: <TripsPage /> },
  { path: 'trips/:tripId', element: ids(['tripId'], <Navigate to="groups" replace />) },
  { path: 'trips/:tripId/groups', element: ids(['tripId'], <GroupsPage />) },
  { path: 'trips/:tripId/groups/:groupId', element: ids(['tripId', 'groupId'], <GroupWorkspacePage />) },
  { path: 'trips/:tripId/manifest', element: ids(['tripId'], <ManifestPage />) },
  { path: 'trips/:tripId/itinerary', element: ids(['tripId'], <ItineraryPage />) },
  { path: 'trips/:tripId/pricing', element: <RequireRole roles={TRIP_PLANNERS}>{ids(['tripId'], <PricingPage />)}</RequireRole> },
  { path: 'passengers', element: <PassengersPage /> },
  { path: 'passengers/:passengerId', element: ids(['passengerId'], <PassengerPage />) },
  { path: 'fleet', element: admin(<FleetPage />) },
  { path: 'fleet/:shipId', element: admin(ids(['shipId'], <ShipPage />)) },
  { path: 'catalogs', element: admin(<Navigate to="/catalogs/ports" replace />) },
  { path: 'catalogs/ports', element: admin(<CatalogPage tab="ports" />) },
  { path: 'catalogs/stateroom-types', element: admin(<CatalogPage tab="stateroom-types" />) },
  { path: 'catalogs/entertainment', element: admin(<CatalogPage tab="entertainment" />) },
  { path: 'catalogs/packages', element: admin(<CatalogPage tab="packages" />) },
  { path: 'admin/accounts', element: admin(<StaffAccountsPage />) },
  ...(import.meta.env.DEV
    ? [
        { path: 'dev/ui', element: admin(<DevUiPage />) },
        { path: 'dev/ui/workspace', element: admin(<DevWorkspacePage />) },
      ]
    : []),
]

/** Passenger portal routes. Parent gate: PASSENGER. */
const portalRoutes: RouteObject[] = [
  { path: 'portal', element: <PortalHomePage /> },
  { path: 'portal/trips/:tripId', element: ids(['tripId'], <PortalTripPage />) },
  { path: 'portal/trips/:tripId/itinerary', element: ids(['tripId'], <PortalItineraryPage />) },
  { path: 'portal/trips/:tripId/dining', element: ids(['tripId'], <PortalDiningPage />) },
  { path: 'portal/trips/:tripId/activities', element: ids(['tripId'], <PortalActivitiesPage />) },
  { path: 'portal/trips/:tripId/statement', element: ids(['tripId'], <PortalStatementPage />) },
  { path: 'portal/account', element: <PortalAccountPage /> },
]

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/404', element: <NotFoundPage /> },
  {
    element: <RequireAuth />,
    children: [
      { index: true, element: <HomeRedirect /> },
      { path: '/change-password', element: <ChangePasswordPage /> },
      { path: '/403', element: <ForbiddenPage /> },
      { element: <RequireRole roles={ALL_STAFF}><StaffLayout /></RequireRole>, children: staffRoutes },
      { element: <RequireRole roles={PASSENGER_ONLY}><PortalLayout /></RequireRole>, children: portalRoutes },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
