import 'server-only'

import { listOrganizationMembers } from '@/features/memberships/queries/list-organization-members'
import { getSessionContext } from '@/lib/auth/get-session-context'
import { createServerSupabase } from '@/lib/supabase/server'
import { LOGGED_ACTIVITY_KINDS } from '@/features/crm-workspace/vocabulary'
import type { TimelineEntry } from '@/features/crm-workspace/types'

const ACTIVITY_LIMIT = 500

/** Every activity on the client (the same rows the Timeline shows, including its quotes and opportunities), newest first. */
export async function listClientActivities(clientId: string): Promise<{ entries: TimelineEntry[]; truncated: boolean; people: Array<{ id: string; name: string }> }> {
  const db = (await createServerSupabase()) as any
  const [{ data, error }, members] = await Promise.all([
    db.rpc('record_timeline', { p_kind: 'client', p_id: clientId, p_limit: ACTIVITY_LIMIT + 1, p_before: null, p_before_id: null }),
    listOrganizationMembers(),
  ])
  if (error) throw error
  const names = new Map(members.map((member) => [member.userId, member.displayName]))
  const logged = new Set<string>(LOGGED_ACTIVITY_KINDS)
  const rows: any[] = data ?? []
  const entries: TimelineEntry[] = rows.slice(0, ACTIVITY_LIMIT).map((row) => ({
    id: row.id, kind: row.kind, subject: row.subject, body: row.body, occurredAt: row.occurred_at, details: row.details ?? {},
    createdBy: row.created_by, author: row.created_by ? names.get(row.created_by) ?? null : null, system: !logged.has(row.kind),
  }))
  const authorIds = [...new Set(entries.map((entry) => entry.createdBy).filter((id): id is string => Boolean(id)))]
  return { entries, truncated: rows.length > ACTIVITY_LIMIT, people: authorIds.map((id) => ({ id, name: names.get(id) ?? 'Former member' })) }
}

/** What the Overview shows, every figure counted from the client's own records. */
export async function getClientOverview(clientId: string) {
  const { organization } = await getSessionContext()
  const db = (await createServerSupabase()) as any
  const org = organization.id
  const [projects, assets, contacts, engagements, quote, invoices, tasks, activities] = await Promise.all([
    db.from('projects').select('id', { count: 'exact', head: true }).eq('organization_id', org).eq('client_id', clientId).eq('status', 'Active').is('archived_at', null),
    db.from('documents').select('id', { count: 'exact', head: true }).eq('organization_id', org).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).is('archived_at', null),
    db.from('contacts').select('id, full_name, email, phone, job_title, is_primary').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).order('is_primary', { ascending: false }).order('full_name').limit(4),
    db.from('client_engagements').select('id, kind, package_key, start_date').eq('organization_id', org).eq('client_id', clientId).is('ended_on', null).order('start_date', { ascending: false }),
    db.from('quotes').select('quote_number, status, total_amount, currency').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).order('created_at', { ascending: false }).limit(1),
    db.from('invoices').select('status, balance_amount, due_date').eq('organization_id', org).eq('client_id', clientId).neq('status', 'Cancelled').neq('status', 'Draft'),
    db.from('tasks').select('id, title, status, due_at').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).neq('status', 'Cancelled').neq('status', 'Complete').order('due_at', { ascending: true, nullsFirst: false }).limit(5),
    db.from('activities').select('id', { count: 'exact', head: true }).eq('organization_id', org).eq('client_id', clientId),
  ])
  for (const result of [projects, assets, contacts, engagements, quote, invoices, tasks, activities]) if (result.error) throw result.error
  const open = (invoices.data ?? []).filter((row: any) => Number(row.balance_amount) > 0)
  const overdue = open.filter((row: any) => row.status === 'Overdue')
  return {
    activeProjects: projects.count ?? 0,
    assetCount: assets.count ?? 0,
    activityCount: activities.count ?? 0,
    contacts: (contacts.data ?? []) as Array<{ id: string; full_name: string; email: string | null; phone: string | null; job_title: string | null; is_primary: boolean }>,
    engagements: (engagements.data ?? []) as Array<{ id: string; kind: string; package_key: string; start_date: string }>,
    latestQuote: (quote.data ?? [])[0] as { quote_number: string; status: string; total_amount: number; currency: string } | undefined,
    billing: invoices.data?.length ? (overdue.length ? 'Overdue' : open.length ? 'Payment outstanding' : 'Up to date') : null,
    nextActions: (tasks.data ?? []) as Array<{ id: string; title: string; status: string; due_at: string | null }>,
  }
}

export type ClientAsset = { id: string; name: string; classification: string; mime: string; size: number; updatedAt: string; description: string | null; owner: string | null }

/** Files linked to this client only (never the organisation's other files). */
export async function listClientAssets(clientId: string): Promise<ClientAsset[]> {
  const { organization } = await getSessionContext()
  const db = (await createServerSupabase()) as any
  const [{ data, error }, members] = await Promise.all([
    db.from('documents').select('id, display_name, classification, mime_type, file_size, updated_at, description, uploaded_by')
      .eq('organization_id', organization.id).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).is('archived_at', null)
      .order('updated_at', { ascending: false }),
    listOrganizationMembers(),
  ])
  if (error) throw error
  const names = new Map(members.map((member) => [member.userId, member.displayName]))
  return (data ?? []).map((row: any) => ({
    id: row.id, name: row.display_name, classification: row.classification, mime: row.mime_type, size: Number(row.file_size),
    updatedAt: row.updated_at, description: row.description, owner: row.uploaded_by ? names.get(row.uploaded_by) ?? null : null,
  }))
}
