import { notFound, redirect } from 'next/navigation'

import { ArchiveConfirmation } from '@/components/shared/archive-confirmation'
import { archiveClientAction } from '@/features/clients/actions/archive-client'
import { getClient } from '@/features/clients/queries/get-client'
import { clientBase } from '@/features/clients/profile-tabs'
import { isUuid } from '@/lib/utils'

// The two-step archive confirmation, as its own address so the profile layout does not need the query string.
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const client = await getClient(clientId)
  if (!client) notFound()
  if (client.archived_at) redirect(clientBase(clientId))
  return (
    <section className="border border-border bg-card p-6">
      <ArchiveConfirmation
        recordName={client.name}
        cancelHref={clientBase(clientId)}
        action={archiveClientAction.bind(null, clientId)}
        description="This removes it from the active clients list. There is no undo through the UI."
        confirmLabel="Yes, archive client"
      />
    </section>
  )
}
