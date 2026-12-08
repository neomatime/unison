import { input } from '@/features/crm-workspace/components/form-parts'
import { RANGE_PRESETS, type RevenueRange } from '../revenue-range'

/** Chooses the period the revenue is shown for. A plain GET form: the choice lives in the address, so it can be bookmarked and shared. */
export function RevenueRangeForm({ range }: { range: RevenueRange }) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-3 border-b border-border px-5 py-3">
      <label className="text-xs font-medium text-muted-foreground">Period
        <select name="range" defaultValue={range.preset} className={`${input} mt-1 w-52`}>{RANGE_PRESETS.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}</select>
      </label>
      <label className="text-xs font-medium text-muted-foreground">From<input type="date" name="from" defaultValue={range.preset === 'custom' ? range.from ?? '' : ''} className={`${input} mt-1 w-40`} /></label>
      <label className="text-xs font-medium text-muted-foreground">To<input type="date" name="to" defaultValue={range.preset === 'custom' ? range.to : ''} className={`${input} mt-1 w-40`} /></label>
      <button className="h-10 bg-brand px-4 text-sm font-semibold text-white">Show</button>
      <p className="basis-full text-xs text-muted-foreground">The dates are used only for a custom range.</p>
      {range.note ? <p role="status" className="basis-full text-xs text-warning">{range.note}</p> : null}
    </form>
  )
}
