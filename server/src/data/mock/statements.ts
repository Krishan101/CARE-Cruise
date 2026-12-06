import { tripStartDate, tripSummary, type StatementInput, type StatementPackage } from '@care/shared/rules'
import type { StatementRepository } from '../statements.ts'
import type { MockStore } from './store.ts'

export function mockStatementRepository(store: MockStore): StatementRepository {
  return {
    async inputFor(groupId) {
      const t = store.tables
      const group = t.AK_GUEST_GROUP.find((g) => g.GROUP_ID === groupId)
      if (!group) return null
      const tripId = group.TRIP_ID
      const summary = tripSummary(t.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID === tripId))
      const startDate = tripStartDate(summary)
      if (!startDate || summary.nights === null) {
        throw new Error(`Trip ${tripId} has no start/end yet, so group ${groupId} has no statement`)
      }
      const dob = (passengerId: number) =>
        t.AK_PASSENGER.find((p) => p.PASSENGER_ID === passengerId)?.DATE_OF_BIRTH ?? startDate

      const cabins: StatementInput['cabins'] = t.AK_STATEROOM_BOOKING.filter((b) => b.GROUP_ID === groupId)
        .map((b) => {
          const room = t.AK_STATEROOM.find((s) => s.STATEROOM_ID === b.STATEROOM_ID)
          const type = t.AK_STATEROOM_TYPE.find((x) => x.STATEROOM_TYPE_ID === room?.STATEROOM_TYPE_ID)
          const price = t.AK_TRIP_STATEROOM.find((p) => p.TRIP_ID === tripId && p.STATEROOM_ID === b.STATEROOM_ID)
          return {
            stateroomId: b.STATEROOM_ID,
            cabinNumber: room?.CABIN_NUMBER ?? '',
            typeName: type?.TYPE_NAME ?? '',
            pricePerNight: price?.PRICE_PER_NIGHT_USD ?? 0,
            extraPerPaxNight: price?.EXTRA_PRICE_PER_PAX_NIGHT ?? null,
            occupants: t.AK_CABIN_OCCUPANCY.filter(
              (o) => o.TRIP_ID === tripId && o.STATEROOM_ID === b.STATEROOM_ID,
            ).map((o) => ({ passengerId: o.PASSENGER_ID, dob: dob(o.PASSENGER_ID) })),
          }
        })
        .sort((a, b) => a.cabinNumber.localeCompare(b.cabinNumber, 'en', { numeric: true }))

      const memberIds = new Set(t.AK_GROUP_MEMBER.filter((m) => m.GROUP_ID === groupId).map((m) => m.PASSENGER_ID))
      const byPackage = new Map<number, StatementPackage>()
      for (const pp of t.AK_PASSENGER_PACKAGE) {
        if (pp.TRIP_ID !== tripId || !memberIds.has(pp.PASSENGER_ID)) continue
        let entry = byPackage.get(pp.PACKAGE_ID)
        if (!entry) {
          const pkg = t.AK_PACKAGE.find((p) => p.PACKAGE_ID === pp.PACKAGE_ID)
          if (!pkg) continue
          entry = {
            packageId: pkg.PACKAGE_ID,
            name: pkg.PACKAGE_NAME,
            pricingUnit: pkg.PRICING_UNIT,
            priceUsd: pkg.PRICE_USD,
            passengerIds: [],
          }
          byPackage.set(pp.PACKAGE_ID, entry)
        }
        entry.passengerIds.push(pp.PASSENGER_ID)
      }

      const entertainment: StatementInput['entertainment'] = t.AK_ENT_RESERVATION.filter((r) => r.GROUP_ID === groupId)
        .sort((a, b) => a.RESERVATION_ID - b.RESERVATION_ID)
        .map((r) => {
          const ent = t.AK_ENTERTAINMENT.find((e) => e.ENTERTAINMENT_ID === r.ENTERTAINMENT_ID)
          return {
            reservationId: r.RESERVATION_ID,
            name: ent?.ENTERTAINMENT_NAME ?? '',
            feePerGuest: ent?.FEE_USD ?? 0,
            guestCount: t.AK_ENT_RESERVATION_GUEST.filter((g) => g.RESERVATION_ID === r.RESERVATION_ID).length,
          }
        })

      const payments: StatementInput['payments'] = t.AK_PAYMENT.filter((p) => p.GROUP_ID === groupId)
        .sort((a, b) => a.PAYMENT_DATE.localeCompare(b.PAYMENT_DATE) || a.PAYMENT_ID - b.PAYMENT_ID)
        .map((p) => ({ paymentId: p.PAYMENT_ID, date: p.PAYMENT_DATE, amount: p.AMOUNT_USD, method: p.PAYMENT_METHOD }))

      return {
        nights: summary.nights,
        tripStartDate: startDate,
        cabins,
        packages: [...byPackage.values()].sort((a, b) => a.packageId - b.packageId),
        entertainment,
        payments,
      }
    },
  }
}
