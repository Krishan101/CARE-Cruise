import type { PaymentMethod, PricingUnit } from '../schema/index.ts'
import { usesBed } from './capacity.ts'
import { formatMoney, plural } from './format.ts'
import { fromCents, toCents } from './money.ts'

export type StatementCabin = {
  stateroomId: number
  cabinNumber: string
  typeName: string
  pricePerNight: number
  extraPerPaxNight: number | null
  occupants: { passengerId: number; dob: string }[]
}

export type StatementPackage = {
  packageId: number
  name: string
  pricingUnit: PricingUnit
  priceUsd: number
  passengerIds: number[]
}

/** Entertainment charge. B1 fallback: feePerGuest = FEE_USD, guestCount = guest rows. */
export type StatementEntertainment = {
  reservationId: number
  name: string
  feePerGuest: number
  guestCount: number
}

export type StatementPayment = { paymentId: number; date: string; amount: number; method: PaymentMethod }

export type StatementInput = {
  nights: number
  tripStartDate: string
  cabins: StatementCabin[]
  packages: StatementPackage[]
  entertainment: StatementEntertainment[]
  payments: StatementPayment[]
}

export type StatementSection = 'cabins' | 'packages' | 'entertainment'
export type StatementLineKind = 'CABIN' | 'SURCHARGE' | 'PACKAGE' | 'ENTERTAINMENT'

export type StatementLine = {
  section: StatementSection
  kind: StatementLineKind
  /** `Balcony`, `Extra guests`, package or activity name. */
  label: string
  /** `$310.00 × 7 nights` */
  working: string
  amount: number
  stateroomId?: number
  cabinNumber?: string
  packageId?: number
  reservationId?: number
}

export type StatementStatus = 'OWING' | 'PAID' | 'CREDIT'

export type GroupStatement = {
  lines: StatementLine[]
  charges: number
  payments: number
  /** charges − payments; negative = in credit. */
  balance: number
  status: StatementStatus
}

const TIMES = ' × '

/** Group statement (handoff §8). All math in integer cents. */
export function groupStatement(input: StatementInput): GroupStatement {
  const { nights, tripStartDate } = input
  const lines: StatementLine[] = []
  const nightsText = plural(nights, 'night')
  const guests = (n: number) => plural(n, 'guest')
  const line = (l: Omit<StatementLine, 'amount'>, cents: number) => lines.push({ ...l, amount: fromCents(cents) })

  for (const cabin of input.cabins) {
    const ref = { stateroomId: cabin.stateroomId, cabinNumber: cabin.cabinNumber }
    line(
      {
        section: 'cabins',
        kind: 'CABIN',
        label: cabin.typeName,
        working: [formatMoney(cabin.pricePerNight), nightsText].join(TIMES),
        ...ref,
      },
      toCents(cabin.pricePerNight) * nights,
    )
    const extra = toCents(cabin.extraPerPaxNight ?? 0)
    const paying = cabin.occupants.filter((o) => usesBed(o.dob, tripStartDate)).length
    if (extra > 0 && paying > 0) {
      line(
        {
          section: 'cabins',
          kind: 'SURCHARGE',
          label: 'Extra guests',
          working: [formatMoney(fromCents(extra)), guests(paying), nightsText].join(TIMES),
          ...ref,
        },
        extra * paying * nights,
      )
    }
  }

  for (const pkg of input.packages) {
    const count = pkg.passengerIds.length
    if (count === 0) continue
    const perNight = pkg.pricingUnit === 'PER_NIGHT'
    const parts = perNight
      ? [formatMoney(pkg.priceUsd), nightsText, guests(count)]
      : [formatMoney(pkg.priceUsd), guests(count)]
    line(
      { section: 'packages', kind: 'PACKAGE', label: pkg.name, working: parts.join(TIMES), packageId: pkg.packageId },
      toCents(pkg.priceUsd) * count * (perNight ? nights : 1),
    )
  }

  for (const ent of input.entertainment) {
    line(
      {
        section: 'entertainment',
        kind: 'ENTERTAINMENT',
        label: ent.name,
        working: [formatMoney(ent.feePerGuest), guests(ent.guestCount)].join(TIMES),
        reservationId: ent.reservationId,
      },
      toCents(ent.feePerGuest) * ent.guestCount,
    )
  }

  const chargeCents = lines.reduce((sum, l) => sum + toCents(l.amount), 0)
  const paymentCents = input.payments.reduce((sum, p) => sum + toCents(p.amount), 0)
  const balanceCents = chargeCents - paymentCents
  return {
    lines,
    charges: fromCents(chargeCents),
    payments: fromCents(paymentCents),
    balance: fromCents(balanceCents),
    status: balanceCents > 0 ? 'OWING' : balanceCents < 0 ? 'CREDIT' : 'PAID',
  }
}
