import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import { ActivityWorkspace } from '@/features/clients/components/activity-workspace'
import { listClientActivities } from '@/features/clients/queries/client-profile-data'
import { getRecordWorkspace } from '@/features/crm-workspace/queries/get-record-workspace'

// Activity: the operational view of the same records the Timeline lists.
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const [{ entries, truncated, people }, workspace] = await Promise.all([listClientActivities(clientId), getRecordWorkspace('client', clientId)])
  const open = workspace.followUps.filter((item) => !item.done)
  return <ActivityWorkspace clientId={clientId} entries={entries} truncated={truncated} people={people} currentUserId={workspace.currentUserId} canModerate={workspace.canModerate}
    taskCount={workspace.followUps.length} openTasks={open.map((item) => ({ id: item.id, title: item.title, dueAt: item.dueAt }))} />
}
