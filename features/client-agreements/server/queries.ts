import 'server-only'

import { listOrganizationMembers } from '@/features/memberships/queries/list-organization-members'
import { getSessionContext } from '@/lib/auth/get-session-context'
import { createServerSupabase } from '@/lib/supabase/server'
import type { Agreement, Client } from '../model'
import { agreementFromRow, clientFromRow, type AgreementRow, type ClientRow } from '../rows'

const COLUMNS = 'reference, client_id, engagement, status, monthly_retainer, monthly_credits, implementation_fee, discount, credit_rate, start_date, months, end_date, manager, commercial_owner, billing_cycle, payment_terms, renewal_method, notice_days, template, rule_version, services, pricing_exception, signed_on'

/** Everything the Agreements screens read from the database: the organisation's agreements and the clients they can be raised for. */
export async function loadAgreementsData(): Promise<{ agreements: Agreement[]; clients: Client[] }> {
  const { organization } = await getSessionContext()
  const db = (await createServerSupabase()) as any
  const [agreements, clients, members] = await Promise.all([
    db.from('agreements').select(COLUMNS).eq('organization_id', organization.id).is('archived_at', null).order('reference', { ascending: false }).limit(2000),
    db.from('clients').select('id, name, industry, status, owner_id, archived_at').eq('organization_id', organization.id).order('name').limit(2000),
    listOrganizationMembers(),
  ])
  if (agreements.error) throw agreements.error
  if (clients.error) throw clients.error
  const names = new Map(members.map((member) => [member.userId, member.displayName]))
  return {
    agreements: (agreements.data as AgreementRow[]).map(agreementFromRow),
    clients: (clients.data as (ClientRow & { archived_at: string | null })[]).map((row) => ({ ...clientFromRow(row, row.owner_id ? names.get(row.owner_id) ?? null : null), ...(row.archived_at ? { status: 'Archived' } : {}) })),
  }
}
