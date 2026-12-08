// The Client Assets repository's rules. Pure: no directive, no server code.
export const ASSET_CATEGORIES = ['Corporate & Legal', 'Brand & Identity', 'Digital Infrastructure', 'Financial Documents', 'Marketing & Media', 'Technology & Systems', 'Operational Resources', 'Strategy & Intelligence', 'Custom Assets'] as const
export type AssetCategory = (typeof ASSET_CATEGORIES)[number]
export const UNCATEGORISED = 'Uncategorised'

export const isAssetCategory = (value: unknown): value is AssetCategory => (ASSET_CATEGORIES as readonly string[]).includes(value as string)

/** File types the private bucket accepts. Keep in step with storage.buckets.allowed_mime_types. */
export const ALLOWED_ASSET_MIME = [
  'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'text/csv', 'text/plain', 'image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'audio/mpeg', 'audio/wav',
] as const
export const MAX_ASSET_BYTES = 50 * 1024 * 1024

export type AssetType = 'Documents' | 'Images' | 'Videos' | 'Links' | 'Other'
export const ASSET_TYPES: readonly AssetType[] = ['Documents', 'Images', 'Videos', 'Links', 'Other']

export type Asset = {
  key: string // `${kind}:${id}`
  kind: 'file' | 'link'
  id: string
  name: string
  description: string | null
  category: string | null
  collectionId: string | null
  mime: string | null
  url: string | null
  size: number | null
  updatedAt: string
  owner: string | null
  scanStatus: string
}

export function assetType(asset: Pick<Asset, 'kind' | 'mime'>): AssetType {
  if (asset.kind === 'link') return 'Links'
  const mime = asset.mime ?? ''
  if (mime.startsWith('image/')) return 'Images'
  if (mime.startsWith('video/')) return 'Videos'
  if (mime === 'application/pdf' || mime.startsWith('text/') || mime.includes('wordprocessingml') || mime.includes('spreadsheetml') || mime.includes('presentationml')) return 'Documents'
  return 'Other'
}

export const fileTypeName = (asset: Pick<Asset, 'kind' | 'mime'>): string => {
  if (asset.kind === 'link') return 'Link'
  const mime = asset.mime ?? ''
  const map: Record<string, string> = { 'application/pdf': 'PDF', 'text/csv': 'CSV', 'text/plain': 'TXT', 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WEBP', 'video/mp4': 'MP4', 'audio/mpeg': 'MP3', 'audio/wav': 'WAV' }
  if (map[mime]) return map[mime]
  if (mime.includes('wordprocessingml')) return 'DOCX'
  if (mime.includes('spreadsheetml')) return 'XLSX'
  if (mime.includes('presentationml')) return 'PPTX'
  return 'File'
}

/** Whether the browser can show it without downloading: images, and PDFs in a new tab. */
export const previewKind = (asset: Pick<Asset, 'kind' | 'mime'>): 'image' | 'pdf' | null =>
  asset.kind === 'link' ? null : (asset.mime ?? '').startsWith('image/') ? 'image' : asset.mime === 'application/pdf' ? 'pdf' : null

export function assetStats(assets: readonly Asset[]) {
  const stats = { total: assets.length, Documents: 0, Images: 0, Videos: 0, Links: 0, Other: 0 } as Record<'total' | AssetType, number>
  for (const asset of assets) stats[assetType(asset)]++
  return stats
}

export function categoryCounts(assets: readonly Asset[]) {
  const counts = new Map<string, number>()
  for (const asset of assets) counts.set(asset.category ?? UNCATEGORISED, (counts.get(asset.category ?? UNCATEGORISED) ?? 0) + 1)
  return counts
}

export type AssetFilter = { query?: string; type?: AssetType | 'All'; category?: string | null; collectionId?: string | null }

export function filterAssets(assets: readonly Asset[], filter: AssetFilter): Asset[] {
  const needle = (filter.query ?? '').trim().toLowerCase()
  return assets.filter((asset) =>
    (!filter.type || filter.type === 'All' || assetType(asset) === filter.type)
    && (!filter.category || (asset.category ?? UNCATEGORISED) === filter.category)
    && (!filter.collectionId || asset.collectionId === filter.collectionId)
    && (!needle || [asset.name, asset.description ?? '', asset.category ?? '', fileTypeName(asset)].some((text) => text.toLowerCase().includes(needle))))
}

export type AssetSortKey = 'name' | 'category' | 'type' | 'size' | 'updated'
export function sortAssets(assets: readonly Asset[], key: AssetSortKey, dir: 1 | -1): Asset[] {
  const value = (asset: Asset): string | number => key === 'name' ? asset.name.toLowerCase() : key === 'category' ? asset.category ?? UNCATEGORISED : key === 'type' ? fileTypeName(asset) : key === 'size' ? asset.size ?? -1 : Date.parse(asset.updatedAt)
  return [...assets].sort((a, b) => {
    const x = value(a), y = value(b)
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true })) * dir
  })
}

export const paginate = <T,>(items: readonly T[], page: number, size: number) => {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(0, page), pages - 1)
  return { pages, current, items: items.slice(current * size, current * size + size) }
}

export const formatBytes = (value: number | null) => value === null ? '—' : value < 1024 ? `${value} B` : value < 1024 ** 2 ? `${(value / 1024).toFixed(1)} KB` : `${(value / 1024 ** 2).toFixed(1)} MB`

/** The reason a file may not be uploaded, or null. */
export function fileIssue(file: { type: string; size: number }): string | null {
  if (!(ALLOWED_ASSET_MIME as readonly string[]).includes(file.type)) return 'This file type is not supported.'
  if (file.size <= 0 || file.size > MAX_ASSET_BYTES) return 'Files must be between 1 byte and 50 MB.'
  return null
}

/** Is this web address safe to store and open? Only http and https. */
export const isWebUrl = (value: string) => /^https?:\/\/[^\s]+$/i.test(value) && value.length <= 2000
