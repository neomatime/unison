'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils'
import { activeClientTab, CLIENT_TABS, clientTabHref } from '../profile-tabs'

export function ClientTabNav({ clientId, counts }: { clientId: string; counts?: Partial<Record<string, number>> }) {
  const active = activeClientTab(usePathname(), clientId)
  return (
    <nav aria-label="Client profile" className="overflow-x-auto border-b border-border">
      <div className="flex min-w-max items-end gap-1">
        {CLIENT_TABS.map((tab) => {
          const count = counts?.[tab.id]
          return (
            <Link
              key={tab.id}
              href={clientTabHref(clientId, tab.id)}
              aria-current={active === tab.id ? 'page' : undefined}
              className={cn('flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors', active === tab.id ? 'border-brand text-brand' : 'border-transparent text-muted-foreground hover:text-foreground')}
            >
              {tab.label}
              {count ? <span className="min-w-5 bg-muted px-1.5 text-center text-xs text-muted-foreground">{count}</span> : null}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
