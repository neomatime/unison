import { notFound } from 'next/navigation'

import { ClientProfileFrame } from '@/features/clients/components/client-profile-frame'
import { getClient } from '@/features/clients/queries/get-client'
import { listOrganizationMembers } from '@/features/memberships/queries/list-organization-members'
import { myRight } from '@/features/rights/server'
import { isUuid } from '@/lib/utils'

// One frame for every client tab: the header, the details panel and the tab bar stay mounted while a tab is chosen.
export default async function ClientProfileLayout({ children, params }: { children: React.ReactNode; params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const client = await getClient(clientId)
  if (!client) notFound()
  const [members, canEdit] = await Promise.all([listOrganizationMembers(), myRight('clients', 'edit')])
  const ownerName = client.owner_id ? members.find((member) => member.userId === client.owner_id)?.displayName ?? null : null
  return <ClientProfileFrame client={client} ownerName={ownerName} canEdit={canEdit}>{children}</ClientProfileFrame>
}
