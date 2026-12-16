import type React from 'react'

import { ModuleGate } from '@/components/shared/module-gate'
import { AgreementsProvider } from '@/features/client-agreements/store'

// UI prototype: every screen under here reads simulated, in-browser data. See features/client-agreements.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ModuleGate moduleId="agreements">
      <AgreementsProvider>{children}</AgreementsProvider>
    </ModuleGate>
  )
}
