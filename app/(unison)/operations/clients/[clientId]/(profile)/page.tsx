import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import { AlertTriangle } from 'lucide-react'

import { TimelineSection } from '@/features/crm-workspace/components/timeline-section'
import { getRecordWorkspace } from '@/features/crm-workspace/queries/get-record-workspace'

// Timeline: the plain chronological history of the relationship. The Activity tab reads the same records.
export default async function Page({ params, searchParams }: { params: Promise<{ clientId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const search = await searchParams
  const workspace = await getRecordWorkspace('client', clientId)
  return <>
    {search.archiveError === '1' ? (
      <div className="flex items-center gap-2 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"><AlertTriangle className="size-4 shrink-0" />The client could not be archived. Please try again.</div>
    ) : null}
    <TimelineSection kind="client" id={clientId} initial={workspace.timeline} currentUserId={workspace.currentUserId} canModerate={workspace.canModerate} />
  </>
}
