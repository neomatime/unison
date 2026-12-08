import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import { ContactsSection } from '@/features/crm-workspace/components/contacts-section'
import { getRecordWorkspace } from '@/features/crm-workspace/queries/get-record-workspace'

// The existing Contacts screen, unchanged: only its address moved from an in-page tab to its own route.
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const workspace = await getRecordWorkspace('client', clientId)
  return <ContactsSection parent={workspace.contactParent} contacts={workspace.contacts} note={workspace.contactsNote} />
}
