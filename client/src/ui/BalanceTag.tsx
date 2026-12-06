import type { GroupBalance } from '@care/shared/api'
import { formatMoney } from '@care/shared/rules'
import { StatusTag } from './StatusTag.tsx'

/**
 * A group balance as DESIGN.md §Domain statuses: `Owing $1,240.00` (warning
 * text), `Paid in full` (success text), `In credit $50.00` (info text).
 * Usage: `<BalanceTag balance={workspace.balance} />`
 */
export function BalanceTag({ balance }: { balance: GroupBalance }) {
  if (balance.status === 'OWING') return <StatusTag variant="text" tone="warning" label={`Owing ${formatMoney(balance.balance)}`} />
  if (balance.status === 'CREDIT') return <StatusTag variant="text" tone="info" label={`In credit ${formatMoney(Math.abs(balance.balance))}`} />
  return <StatusTag variant="text" tone="success" label="Paid in full" />
}
