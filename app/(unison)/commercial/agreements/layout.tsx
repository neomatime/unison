import type React from 'react'

import { ModuleGate } from '@/components/shared/module-gate'
import { AgreementsProvider } from '@/features/client-agreements/store'
import { loadPricing } from '@/features/client-agreements/server/pricing'
import { loadAgreementsData } from '@/features/client-agreements/server/queries'
import { requireViewOrRedirect } from '@/features/rights/server'

// Agreements and clients are read from the database here, behind the module gate and the Agreements "view" right.
// Prices and the scope catalogue come from LOGIC ONE. Renewals, amendments, documents, credits and delivery are still simulated in the browser. See features/client-agreements.
export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ModuleGate moduleId="agreements">
      <Loaded>{children}</Loaded>
    </ModuleGate>
  )
}

async function Loaded({ children }: { children: React.ReactNode }) {
  await requireViewOrRedirect('agreements')
  const [{ agreements, clients }, { pricing, error }] = await Promise.all([loadAgreementsData(), loadPricing()])
  return <AgreementsProvider agreements={agreements} clients={clients} pricing={pricing} pricingError={error}>{children}</AgreementsProvider>
}
