// Shown in place of a client tab's content while it loads; the client's header, details panel and tab bar stay on screen.
export default function ClientTabLoading() {
  const block = 'bg-muted motion-safe:animate-pulse'
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="space-y-5">
      <span className="sr-only">Loading this tab</span>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((index) => <div key={index} className="space-y-3 border border-border bg-card px-4 py-4"><div className={`${block} h-7 w-16`} /><div className={`${block} h-3 w-24`} /></div>)}
      </div>
      <div aria-hidden="true" className="border border-border bg-card">
        <div className="border-b border-border px-5 py-4"><div className={`${block} h-4 w-40`} /></div>
        <div className="divide-y divide-border">
          {[0, 1, 2, 3, 4].map((index) => <div key={index} className="flex items-center justify-between gap-4 px-5 py-4"><div className="space-y-2"><div className={`${block} h-3.5 w-56 max-w-full`} /><div className={`${block} h-3 w-36 max-w-full`} /></div><div className={`${block} h-3 w-16`} /></div>)}
        </div>
      </div>
    </div>
  )
}
