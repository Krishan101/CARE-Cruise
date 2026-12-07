import bcrypt from 'bcryptjs'
import type { StaffAccount } from '@care/shared/api'
import { ruleMessage, RULES } from '@care/shared/rules'
import { conflict, notFound, ruleViolation, validationError } from '../../core/errors.ts'
import type { Handlers } from '../../core/handler.ts'
import type { DataContext } from '../../data/index.ts'
import { staffAccountRepository, type StaffRecord } from './repo.ts'

/** "Now" on the server clock as `YYYY-MM-DDTHH:MM:SS` (no timezone, like every stored datetime). */
function nowDateTime(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

type CompleteStaffRecord = StaffRecord & { staff: NonNullable<StaffRecord['staff']> }

/** R10: a STAFF account must have its AK_STAFF_ACCOUNT row. */
function requireStaffRow(record: StaffRecord): asserts record is CompleteStaffRecord {
  if (!record.staff) throw ruleViolation(RULES.R10_ACCOUNT_TYPE_MISMATCH, ruleMessage(RULES.R10_ACCOUNT_TYPE_MISMATCH, {}))
}

async function toDto(record: CompleteStaffRecord, data: DataContext): Promise<StaffAccount> {
  const { account, staff } = record
  let createdBy: StaffAccount['createdBy'] = null
  if (account.CREATED_BY !== null) {
    const creator = await data.repos.accounts.getProfile(account.CREATED_BY)
    if (creator) {
      const person = creator.staff ?? creator.passenger
      createdBy = {
        accountId: creator.account.ACCOUNT_ID,
        displayName: person ? `${person.FIRST_NAME} ${person.LAST_NAME}` : creator.account.USERNAME,
      }
    }
  }
  return {
    accountId: account.ACCOUNT_ID,
    username: account.USERNAME,
    firstName: staff.FIRST_NAME,
    lastName: staff.LAST_NAME,
    permissionLevel: staff.PERMISSION_LEVEL,
    isActive: account.IS_ACTIVE === 'T',
    mustChangePassword: account.MUST_CHANGE_PASSWORD === 'T',
    createdDate: account.CREATED_DATE,
    createdBy,
  }
}

/** Reads a STAFF account, 404 for a missing or passenger account, R10 for a missing subtype row. */
async function getStaff(data: DataContext, accountId: number): Promise<CompleteStaffRecord> {
  const record = await staffAccountRepository(data.db).get(accountId)
  if (!record || record.account.ACCOUNT_TYPE !== 'STAFF') throw notFound('Staff account not found')
  requireStaffRow(record)
  return record
}

/** S2: staff accounts. ADMIN only; the role gate (R9) runs before these handlers. */
export const handlers: Handlers = {
  /** Staff accounts with a broken subtype row (R10) are left out; they can't sign in either. */
  'staffAccounts.list': async ({ data }) => {
    const records = await staffAccountRepository(data.db).list()
    return Promise.all(records.filter((r): r is CompleteStaffRecord => r.staff !== null).map((r) => toDto(r, data)))
  },

  /** AK_USER_ACCOUNT (STAFF) + AK_STAFF_ACCOUNT in one transaction; the new user must change the password. */
  'staffAccounts.create': async ({ body, user, data }) => {
    const passwordHash = await bcrypt.hash(body.initialPassword, 10)
    const accountId = await data.db.transaction(async () => {
      const existing = await data.repos.accounts.findByUsername(body.username)
      if (existing) {
        throw conflict(`The username ${body.username} is already taken. Choose another.`, existing.ACCOUNT_ID, 'username')
      }
      return staffAccountRepository(data.db).insert({
        username: body.username,
        passwordHash,
        firstName: body.firstName,
        lastName: body.lastName,
        permissionLevel: body.permissionLevel,
        createdBy: user.accountId,
        createdDate: nowDateTime(),
      })
    })
    return toDto(await getStaff(data, accountId), data)
  },

  /** Change the access level and/or activate or deactivate. Admins can't lock themselves out. */
  'staffAccounts.update': async ({ params, body, user, data }) => {
    const record = await getStaff(data, params.accountId)
    if (record.account.ACCOUNT_ID === user.accountId) {
      if (body.isActive === false) throw validationError("You can't deactivate your own account.", 'isActive')
      if (body.permissionLevel !== undefined && body.permissionLevel !== record.staff.PERMISSION_LEVEL) {
        throw validationError("You can't change your own access level.", 'permissionLevel')
      }
    }
    await data.db.transaction(() => staffAccountRepository(data.db).update(params.accountId, body))
    return toDto(await getStaff(data, params.accountId), data)
  },
}
