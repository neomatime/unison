import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import Link from 'next/link'
import { Download, FileText, Upload } from 'lucide-react'

import { listClientAssets } from '@/features/clients/queries/client-profile-data'
import { clientTabHref } from '@/features/clients/profile-tabs'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { fileTypeLabel } from '@/features/documents/file-categories'
import { formatDate } from '@/lib/utils'

const bytes = (value: number) => value < 1024 ? `${value} B` : value < 1024 ** 2 ? `${(value / 1024).toFixed(1)} KB` : `${(value / 1024 ** 2).toFixed(1)} MB`

// Client Assets: the files stored against this client (and no other client's).
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const assets = await listClientAssets(clientId)
  const upload = `/records/documents/upload?return=${encodeURIComponent(clientTabHref(clientId, 'assets'))}`
  return (
    <WorkspaceSection
      title="Client assets"
      description="Documents and files kept for this client. Stored privately; only members of this organisation can open them."
      action={<Link href={upload} className="inline-flex h-9 items-center gap-2 bg-brand px-4 text-sm font-semibold text-white"><Upload className="size-4" />Add asset</Link>}
    >
      {assets.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="bg-muted/30 text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">{['Name', 'Category', 'Size', 'Updated', 'Owner', ''].map((label) => <th key={label} className="px-5 py-3">{label}</th>)}</tr></thead>
            <tbody>{assets.map((asset) => (
              <tr key={asset.id} className="border-t border-border">
                <td className="px-5 py-3"><span className="inline-flex items-center gap-2"><FileText className="size-4 text-muted-foreground" />{asset.name}</span>{asset.description ? <p className="mt-1 text-xs text-muted-foreground">{asset.description}</p> : null}</td>
                <td className="px-5 py-3 text-xs">{fileTypeLabel(asset.classification)}</td>
                <td className="px-5 py-3 text-xs text-muted-foreground">{bytes(asset.size)}</td>
                <td className="px-5 py-3 text-xs text-muted-foreground">{formatDate(asset.updatedAt)}</td>
                <td className="px-5 py-3 text-xs text-muted-foreground">{asset.owner ?? '—'}</td>
                <td className="px-5 py-3"><a href={`/api/documents/${asset.id}/download`} aria-label={`Download ${asset.name}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"><Download className="size-3.5" />Download</a></td>
              </tr>))}</tbody>
          </table>
        </div>
      ) : <p className="px-5 py-10 text-center text-sm text-muted-foreground">No assets yet. Add the first file for this client.</p>}
    </WorkspaceSection>
  )
}
