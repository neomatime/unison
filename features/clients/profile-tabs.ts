// The client profile's tabs, in the approved order. Pure: no directive, no server code. Agreements, Projects, Growth Plan and
// Readiness are deliberately not tabs; agreements live inside Commercial.
export const CLIENT_TABS = [
  { id: 'timeline', label: 'Timeline', path: '' },
  { id: 'overview', label: 'Overview', path: '/overview' },
  { id: 'contacts', label: 'Contacts', path: '/contacts' },
  { id: 'assets', label: 'Client Assets', path: '/assets' },
  { id: 'domains', label: 'Domains', path: '/domains' },
  { id: 'legal', label: 'Legal & Compliance', path: '/legal' },
  { id: 'commercial', label: 'Commercial', path: '/commercial' },
  { id: 'activity', label: 'Activity', path: '/activity' },
] as const

export type ClientTabId = (typeof CLIENT_TABS)[number]['id']

export const clientBase = (clientId: string) => `/operations/clients/${clientId}`
export const clientTabHref = (clientId: string, tab: ClientTabId) => `${clientBase(clientId)}${CLIENT_TABS.find((t) => t.id === tab)!.path}`

/** Which tab a pathname belongs to; the Timeline is the client's own address. */
export function activeClientTab(pathname: string, clientId: string): ClientTabId | null {
  const base = clientBase(clientId)
  if (pathname === base || pathname === `${base}/`) return 'timeline'
  const rest = pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : null
  if (rest === null) return null
  return CLIENT_TABS.find((tab) => tab.path && (rest === tab.path || rest.startsWith(`${tab.path}/`)))?.id ?? null
}
