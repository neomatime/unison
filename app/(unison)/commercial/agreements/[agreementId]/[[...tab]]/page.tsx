import { notFound } from 'next/navigation'

import { AgreementWorkspace } from '@/features/client-agreements/components/workspace'

const TABS = ['', 'terms', 'scope', 'credits', 'delivery', 'renewals', 'documents', 'activity']

export default async function Page({ params }: { params: Promise<{ agreementId: string; tab?: string[] }> }) {
  const { agreementId, tab } = await params
  const slug = tab?.join('/') ?? ''
  if (!TABS.includes(slug)) notFound()
  return <AgreementWorkspace agreementId={agreementId} tab={slug} />
}
