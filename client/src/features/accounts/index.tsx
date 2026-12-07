import { useMemo, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import type { StaffAccount } from '@care/shared/api'
import { ROLE_LABEL, useMe } from '../../lib/auth.ts'
import { toInlineError } from '../../lib/errors.ts'
import { DataTable, DateTime, EmptyState, EMPTY_VALUE, Page, PageHeader, RuleNotice, StatusTag } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import { useStaffAccounts } from './api.ts'
import { LEVEL_OPTIONS } from './levels.ts'
import { CreateStaffAccountPanel, EditStaffAccountPanel } from './panels.tsx'

function AccountStatus({ account }: { account: StaffAccount }) {
  if (!account.isActive) return <StatusTag tone="gray" label="Inactive" />
  if (account.mustChangePassword) return <StatusTag tone="warning" label="Password reset pending" />
  return <StatusTag tone="success" label="Active" />
}

const byLastName = (a: StaffAccount, b: StaffAccount) =>
  a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName)

/** `/admin/accounts` (ADMIN): staff logins, their access level and whether they can sign in. */
export function StaffAccountsPage() {
  const { data: me } = useMe()
  const accounts = useStaffAccounts()
  const [q, setQ] = useState('')
  const [levelFilter, setLevelFilter] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [createKey, setCreateKey] = useState(0)
  const [editingId, setEditingId] = useState<number | null>(null)

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (accounts.data ?? [])
      .filter((a) => !levelFilter || a.permissionLevel === levelFilter)
      .filter(
        (a) =>
          !needle ||
          `${a.firstName} ${a.lastName}`.toLowerCase().includes(needle) ||
          a.username.toLowerCase().includes(needle),
      )
      .sort(byLastName)
  }, [accounts.data, q, levelFilter])

  const editing = accounts.data?.find((a) => a.accountId === editingId) ?? null

  const openCreate = () => {
    setCreateKey((k) => k + 1)
    setIsCreating(true)
  }

  const columns: DataColumn<StaffAccount>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (a) => (
        <Link
          href={`#account-${a.accountId}`}
          onClick={(e) => {
            e.preventDefault()
            setEditingId(a.accountId)
          }}
        >
          {`${a.firstName} ${a.lastName}`}
        </Link>
      ),
    },
    { key: 'username', header: 'Username' },
    { key: 'permissionLevel', header: 'Access level', render: (a) => ROLE_LABEL[a.permissionLevel] },
    { key: 'status', header: 'Status', render: (a) => <AccountStatus account={a} /> },
    { key: 'createdBy', header: 'Created by', render: (a) => a.createdBy?.displayName ?? EMPTY_VALUE },
    { key: 'createdDate', header: 'Created', render: (a) => <DateTime value={a.createdDate} mode="date" /> },
  ]

  const loadError = toInlineError(accounts.error)

  return (
    <Page>
      <PageHeader
        title="Staff accounts"
        actions={<Button label="New staff account" variant="primary" onClick={openCreate} />}
      />
      {loadError ? (
        <RuleNotice kind="page" status="error" title="Staff accounts couldn't be loaded" description={loadError.message} />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          idKey="accountId"
          noun="account"
          search={{ value: q, onChange: setQ, label: 'Search staff accounts', placeholder: 'Search name or username' }}
          filters={
            <Selector
              label="Access level"
              isLabelHidden
              size="sm"
              placeholder="All access levels"
              hasClear
              value={levelFilter}
              onChange={setLevelFilter}
              options={LEVEL_OPTIONS}
            />
          }
          empty={
            accounts.isPending ? (
              <EmptyState title="Loading staff accounts" />
            ) : q || levelFilter ? (
              <EmptyState title="No staff accounts match the search" />
            ) : (
              <EmptyState
                title="No staff accounts yet"
                action={<Button label="New staff account" variant="primary" onClick={openCreate} />}
              />
            )
          }
        />
      )}
      <CreateStaffAccountPanel
        key={createKey}
        isOpen={isCreating}
        onClose={() => setIsCreating(false)}
        onCreated={() => setIsCreating(false)}
      />
      {editing && (
        <EditStaffAccountPanel
          key={editing.accountId}
          account={editing}
          isSelf={editing.accountId === me?.accountId}
          isOpen
          onClose={() => setEditingId(null)}
          onSaved={() => setEditingId(null)}
        />
      )}
    </Page>
  )
}
