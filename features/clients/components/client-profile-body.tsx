'use client'

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

const KEY = 'unison.client-details-collapsed'

/** The details panel beside the tabs, which can be folded away to give the tab the full width. The choice is remembered on this device. */
export function ClientProfileBody({ details, children }: { details: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    try { setCollapsed(window.localStorage.getItem(KEY) === '1') } catch { /* private mode: stay open */ }
  }, [])
  function toggle() {
    setCollapsed((now) => {
      try { window.localStorage.setItem(KEY, now ? '0' : '1') } catch { /* not remembered */ }
      return !now
    })
  }
  return (
    <div className={cn('mt-5 grid gap-6 lg:items-start', collapsed ? 'lg:grid-cols-[minmax(0,1fr)]' : 'lg:grid-cols-[19rem_minmax(0,1fr)]')}>
      <aside id="client-details" aria-label="Client details" className={cn('border border-border bg-card p-6', collapsed && 'lg:hidden')}>
        {details}
      </aside>
      <div className="min-w-0">
        <button type="button" onClick={toggle} aria-expanded={!collapsed} aria-controls="client-details" className="mb-3 hidden items-center gap-2 border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground lg:inline-flex">
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          {collapsed ? 'Show details' : 'Hide details'}
        </button>
        {children}
      </div>
    </div>
  )
}
