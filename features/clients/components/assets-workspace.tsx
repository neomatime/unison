'use client'

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Download, ExternalLink, Eye, FileText, FolderPlus, Image as ImageIcon, LayoutGrid, Link2, List, Upload, Video } from 'lucide-react'

import { useShellContext } from '@/components/layout/shell-context'
import { Dropdown } from '@/components/ui/select'
import { area, Feedback, input } from '@/features/crm-workspace/components/form-parts'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import type { ActionState } from '@/features/crm-workspace/types'
import { createBrowserSupabase } from '@/lib/supabase/client'
import { cn, formatDate } from '@/lib/utils'
import { addLinkAction, archiveAssetsAction, createCollectionAction, moveAssetsAction, registerUploadsAction, rescanAssetAction, updateAssetAction } from '../actions/profile-assets'
import { canOpen, scanLabel } from '../scan-model'
import {
  ASSET_CATEGORIES, ASSET_TYPES, assetType, categoryCounts, fileIssue, fileTypeName, filterAssets, formatBytes, paginate, previewKind, sortAssets, UNCATEGORISED,
  type Asset, type AssetSortKey, type AssetType,
} from '../assets-model'

type Collection = { id: string; name: string }
type Panel = null | 'upload' | 'link' | 'collection'

function TypeIcon({ asset }: { asset: Asset }) {
  const type = assetType(asset)
  const Icon = type === 'Links' ? Link2 : type === 'Images' ? ImageIcon : type === 'Videos' ? Video : FileText
  return <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
}

/** Category plus, under Custom Assets, the collection. Both are controlled so the parent can read them. */
function Placement({ category, collection, setCategory, setCollection, collections, includeUncategorised }: { category: string; collection: string; setCategory: (value: string) => void; setCollection: (value: string) => void; collections: Collection[]; includeUncategorised?: boolean }) {
  return <>
    <label className="block text-xs font-medium text-muted-foreground">Category
      <Dropdown name="category" aria-label="Category" value={category} onChange={(event) => { setCategory(event.target.value); if (event.target.value !== 'Custom Assets') setCollection('') }} className={`${input} mt-1`}>
        {includeUncategorised ? <option value="">{UNCATEGORISED}</option> : null}
        {ASSET_CATEGORIES.map((name) => <option key={name} value={name}>{name}</option>)}
      </Dropdown>
    </label>
    {category === 'Custom Assets' ? <label className="block text-xs font-medium text-muted-foreground">Collection
      <Dropdown name="collection_id" aria-label="Collection" value={collection} onChange={(event) => setCollection(event.target.value)} className={`${input} mt-1`}>
        <option value="">No collection</option>{collections.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </Dropdown>
    </label> : null}
  </>
}

function UploadPanel({ clientId, collections, onDone }: { clientId: string; collections: Collection[]; onDone: () => void }) {
  const { organization } = useShellContext()
  const supabase = useMemo(() => createBrowserSupabase(), [])
  const [files, setFiles] = useState<Array<{ file: File; issue: string | null }>>([])
  const [category, setCategory] = useState('Operational Resources')
  const [collection, setCollection] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<ActionState>()
  const inputRef = useRef<HTMLInputElement>(null)

  function add(list: FileList | File[]) {
    setFiles((current) => [...current, ...Array.from(list).map((file) => ({ file, issue: fileIssue(file) }))])
    setMessage(undefined)
  }

  async function upload() {
    const ready = files.filter((item) => !item.issue)
    if (!ready.length) return setMessage({ error: 'Choose at least one supported file.' })
    setBusy(true)
    setMessage(undefined)
    const stored: Array<{ storagePath: string; name: string; mime: string; size: number }> = []
    for (const { file } of ready) {
      const safe = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'file'
      const storagePath = `${organization.id}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safe}`
      const { error } = await supabase.storage.from('documents').upload(storagePath, file, { contentType: file.type, upsert: false })
      if (!error) stored.push({ storagePath, name: file.name, mime: file.type, size: file.size })
    }
    const result = stored.length ? await registerUploadsAction(clientId, stored, { category, collectionId: collection || null, description: description.trim() || null }) : { error: 'No file could be uploaded.' }
    setBusy(false)
    if (result?.error) {
      // A refusal (for instance no permission) leaves the files in the bucket unregistered; remove them.
      if (!('saved' in result) || !result.saved) await supabase.storage.from('documents').remove(stored.map((item) => item.storagePath))
      return setMessage({ error: result.error })
    }
    setFiles([])
    onDone()
  }

  return (
    <div className="space-y-3 bg-muted/20 p-5">
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); add(event.dataTransfer.files) }}
        className="flex flex-col items-center gap-2 border border-dashed border-border bg-background px-4 py-6 text-center text-sm"
      >
        <Upload aria-hidden="true" className="size-5 text-muted-foreground" />
        <p>Drop files here, or <button type="button" onClick={() => inputRef.current?.click()} className="font-semibold text-brand hover:underline">choose files</button></p>
        <p className="text-xs text-muted-foreground">PDF, Word, Excel, PowerPoint, CSV, text, PNG, JPG, WEBP, MP4, MP3 and WAV, up to 50 MB each.</p>
        <input ref={inputRef} type="file" multiple hidden aria-label="Choose files" onChange={(event) => { if (event.target.files) add(event.target.files); event.target.value = '' }} />
      </div>
      {files.length ? <ul className="divide-y divide-border border border-border bg-background text-sm">{files.map((item, index) => (
        <li key={`${item.file.name}-${index}`} className="flex items-center justify-between gap-3 px-3 py-2">
          <span className="truncate">{item.file.name} <span className="text-xs text-muted-foreground">{formatBytes(item.file.size)}</span></span>
          <span className="flex items-center gap-3">{item.issue ? <span className="text-xs text-destructive">{item.issue}</span> : null}<button type="button" onClick={() => setFiles((current) => current.filter((_, at) => at !== index))} className="text-xs font-semibold">Remove</button></span>
        </li>))}</ul> : null}
      <div className="grid gap-3 md:grid-cols-2">
        <Placement category={category} collection={collection} setCategory={setCategory} setCollection={setCollection} collections={collections} />
        <label className="block text-xs font-medium text-muted-foreground md:col-span-2">Description (optional)<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} className={`${area} mt-1`} /></label>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Feedback state={message} />
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={onDone} className="border border-border px-4 py-2 text-sm font-semibold">Cancel</button>
          <button type="button" disabled={busy} onClick={() => void upload()} className="bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Uploading…' : 'Upload'}</button>
        </div>
      </div>
    </div>
  )
}

/** Adds a link, or edits an asset's name, description, category and (for a link) address. */
function AssetForm({ clientId, asset, collections, onDone }: { clientId: string; asset?: Asset; collections: Collection[]; onDone: () => void }) {
  const save = asset ? updateAssetAction.bind(null, clientId, asset.kind, asset.id) : addLinkAction.bind(null, clientId)
  const [state, action, pending] = useActionState(save, undefined)
  const [category, setCategory] = useState(asset ? asset.category ?? '' : 'Digital Infrastructure')
  const [collection, setCollection] = useState(asset?.collectionId ?? '')
  const router = useRouter()
  useEffect(() => { if (state?.success) { router.refresh(); onDone() } }, [state, onDone, router])
  const isLink = !asset || asset.kind === 'link'
  return (
    <form action={action} className="grid gap-3 bg-muted/20 p-5 md:grid-cols-2">
      <label className="block text-xs font-medium text-muted-foreground">Name<input name="name" required defaultValue={asset?.name} maxLength={200} className={`${input} mt-1`} /></label>
      {isLink ? <label className="block text-xs font-medium text-muted-foreground">Web address<input name="url" type="url" required defaultValue={asset?.url ?? ''} placeholder="https://" className={`${input} mt-1`} /></label> : <div />}
      <Placement category={category} collection={collection} setCategory={setCategory} setCollection={setCollection} collections={collections} includeUncategorised={Boolean(asset)} />
      <label className="block text-xs font-medium text-muted-foreground md:col-span-2">Description<textarea name="description" defaultValue={asset?.description ?? ''} maxLength={500} className={`${area} mt-1`} /></label>
      <div className="flex items-center justify-between gap-3 md:col-span-2">
        <Feedback state={state} />
        <div className="ml-auto flex gap-2"><button type="button" onClick={onDone} className="border border-border px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={pending} className="bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? 'Saving…' : asset ? 'Save changes' : 'Add link'}</button></div>
      </div>
    </form>
  )
}

function CollectionForm({ clientId, onDone }: { clientId: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(createCollectionAction.bind(null, clientId), undefined)
  const router = useRouter()
  useEffect(() => { if (state?.success) { router.refresh(); onDone() } }, [state, onDone, router])
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 bg-muted/20 p-5">
      <label className="block min-w-60 flex-1 text-xs font-medium text-muted-foreground">Collection name<input name="name" required maxLength={80} className={`${input} mt-1`} /></label>
      <button disabled={pending} className="h-10 bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60">Create collection</button>
      <button type="button" onClick={onDone} className="h-10 border border-border px-4 text-sm font-semibold">Cancel</button>
      <Feedback state={state} />
    </form>
  )
}

function Preview({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div role="dialog" aria-modal="true" aria-label={`Preview of ${asset.name}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={onClose}>
      <div className="max-h-full max-w-4xl overflow-auto border border-border bg-card p-3" onClick={(event) => event.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between gap-4 text-sm"><span className="truncate font-medium">{asset.name}</span><button type="button" autoFocus onClick={onClose} className="border border-border px-3 py-1 text-xs font-semibold">Close</button></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/documents/${asset.id}/download`} alt={asset.name} className="max-h-[75vh] max-w-full" />
      </div>
    </div>
  )
}

export function AssetsWorkspace({ clientId, assets, collections, canCreate, canEdit, canDelete }: { clientId: string; assets: Asset[]; collections: Collection[]; canCreate: boolean; canEdit: boolean; canDelete: boolean }) {
  const router = useRouter()
  const [panel, setPanel] = useState<Panel>(null)
  const [menu, setMenu] = useState(false)
  const [category, setCategory] = useState<string | null>(null)
  const [collectionId, setCollectionId] = useState<string | null>(null)
  const [type, setType] = useState<AssetType | 'All'>('All')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: AssetSortKey; dir: 1 | -1 }>({ key: 'updated', dir: -1 })
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [size, setSize] = useState(10)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState<Asset | null>(null)
  const [moveCategory, setMoveCategory] = useState('Operational Resources')
  const [moveCollection, setMoveCollection] = useState('')
  const [notice, setNotice] = useState<ActionState>()
  const [working, startWork] = useTransition()

  const counts = useMemo(() => categoryCounts(assets), [assets])
  const byCategory = useMemo(() => filterAssets(assets, { category, collectionId, query }), [assets, category, collectionId, query])
  const typeCount = (name: AssetType | 'All') => name === 'All' ? byCategory.length : filterAssets(byCategory, { type: name }).length
  const rows = useMemo(() => sortAssets(filterAssets(byCategory, { type }), sort.key, sort.dir), [byCategory, type, sort])
  const paged = paginate(rows, page, size)
  const chosen = assets.filter((asset) => selected.has(asset.key))
  const editingAsset = editing ? assets.find((asset) => asset.key === editing) : undefined

  function run(action: () => Promise<ActionState>) {
    setNotice(undefined)
    startWork(async () => {
      const result = await action()
      setNotice(result)
      if (result?.success) { setSelected(new Set()); router.refresh() }
    })
  }
  const items = (list: Asset[]) => list.map((asset) => ({ kind: asset.kind, id: asset.id }))
  const toggle = (key: string) => setSelected((current) => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next })
  const allOnPage = paged.items.length > 0 && paged.items.every((asset) => selected.has(asset.key))
  const sortHeader = (key: AssetSortKey, label: string) => <button type="button" onClick={() => setSort((now) => ({ key, dir: now.key === key && now.dir === 1 ? -1 : 1 }))} className="uppercase">{label}{sort.key === key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button>

  const openAction = (asset: Asset) => asset.kind === 'link'
    ? <a href={asset.url ?? '#'} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"><ExternalLink className="size-3.5" />Open</a>
    : <a href={`/api/documents/${asset.id}/download?download=1`} aria-label={`Download ${asset.name}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"><Download className="size-3.5" />Download</a>
  const previewAction = (asset: Asset) => {
    const kind = previewKind(asset)
    if (kind === 'image') return <button type="button" onClick={() => setPreviewing(asset)} aria-label={`Preview ${asset.name}`} className="inline-flex items-center gap-1 text-xs font-semibold"><Eye className="size-3.5" />Preview</button>
    if (kind === 'pdf') return <a href={`/api/documents/${asset.id}/download`} target="_blank" rel="noopener noreferrer" aria-label={`Preview ${asset.name}`} className="inline-flex items-center gap-1 text-xs font-semibold"><Eye className="size-3.5" />Preview</a>
    return null
  }
  const blocked = (asset: Asset) => asset.kind === 'file' && !canOpen(asset.scanStatus)
  const rowActions = (asset: Asset) => <div className="flex flex-wrap items-center justify-end gap-3">
    {blocked(asset) ? <>
      <span className="text-xs text-destructive">{scanLabel(asset.scanStatus)}</span>
      {canEdit ? <button type="button" disabled={working} onClick={() => run(() => rescanAssetAction(clientId, asset.id))} aria-label={`Rescan ${asset.name}`} className="text-xs font-semibold disabled:opacity-60">Rescan</button> : null}
    </> : <>{previewAction(asset)}{openAction(asset)}</>}
    {canEdit ? <button type="button" onClick={() => { setEditing(asset.key); setPanel(null) }} aria-label={`Edit ${asset.name}`} className="text-xs font-semibold">Edit</button> : null}
  </div>

  return (
    <div className="space-y-5">
      <section aria-label="Categories" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ASSET_CATEGORIES.map((name) => {
          const isCustom = name === 'Custom Assets'
          const active = category === name
          return (
            <button key={name} type="button" aria-pressed={active} onClick={() => { setCategory(active ? null : name); setCollectionId(null); setPage(0) }} className={cn('border bg-card px-4 py-3 text-left transition-colors hover:border-muted-foreground/45', active ? 'border-brand' : 'border-border')}>
              <p className="text-sm font-medium text-foreground">{name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{counts.get(name) ?? 0} asset{(counts.get(name) ?? 0) === 1 ? '' : 's'}{isCustom ? ` · ${collections.length} collection${collections.length === 1 ? '' : 's'}` : ''}</p>
            </button>
          )
        })}
      </section>
      {category === 'Custom Assets' && collections.length ? <div className="flex flex-wrap gap-2" role="group" aria-label="Collections">
        {collections.map((item) => <button key={item.id} type="button" aria-pressed={collectionId === item.id} onClick={() => { setCollectionId(collectionId === item.id ? null : item.id); setPage(0) }} className={cn('px-3 py-1.5 text-xs font-medium', collectionId === item.id ? 'bg-brand text-white' : 'bg-muted text-muted-foreground hover:text-foreground')}>{item.name}</button>)}
      </div> : null}

      <WorkspaceSection
        title="All assets"
        description={category ? `Showing ${category}${collectionId ? `: ${collections.find((c) => c.id === collectionId)?.name}` : ''}. Choose the category again to clear it.` : 'Every file and link kept for this client.'}
        action={canCreate ? (
          <div className="relative">
            <button type="button" onClick={() => setMenu((open) => !open)} aria-haspopup="menu" aria-expanded={menu} className="inline-flex h-9 items-center gap-2 bg-brand px-4 text-sm font-semibold text-white"><Upload className="size-4" />Add asset</button>
            {menu ? <div role="menu" className="absolute right-0 z-20 mt-1 w-48 border border-border bg-card py-1 text-sm shadow-lg">
              {([['upload', 'Upload files', Upload], ['link', 'Add a link', Link2], ['collection', 'New collection', FolderPlus]] as const).map(([id, label, Icon]) => (
                <button key={id} type="button" role="menuitem" onClick={() => { setPanel(id); setMenu(false); setEditing(null) }} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted"><Icon className="size-4" />{label}</button>))}
            </div> : null}
          </div>
        ) : null}
      >
        {panel === 'upload' ? <div className="border-b border-border"><UploadPanel clientId={clientId} collections={collections} onDone={() => { setPanel(null); router.refresh() }} /></div> : null}
        {panel === 'link' ? <div className="border-b border-border"><AssetForm clientId={clientId} collections={collections} onDone={() => setPanel(null)} /></div> : null}
        {panel === 'collection' ? <div className="border-b border-border"><CollectionForm clientId={clientId} onDone={() => setPanel(null)} /></div> : null}
        {editingAsset ? <div className="border-b border-border"><AssetForm clientId={clientId} asset={editingAsset} collections={collections} onDone={() => setEditing(null)} /></div> : null}

        {assets.length ? <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
            <div role="tablist" aria-label="Asset type" className="flex flex-wrap gap-1">
              {(['All', ...ASSET_TYPES] as const).map((name) => <button key={name} type="button" role="tab" aria-selected={type === name} onClick={() => { setType(name); setPage(0) }} className={cn('px-3 py-1.5 text-xs font-medium', type === name ? 'bg-brand text-white' : 'bg-muted text-muted-foreground hover:text-foreground')}>{name} ({typeCount(name)})</button>)}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0) }} aria-label="Search assets" placeholder="Search assets…" className="h-9 w-48 border border-border bg-background px-3 text-sm" />
              <Dropdown aria-label="Sort by" value={`${sort.key}:${sort.dir}`} onChange={(event) => { const [key, dir] = event.target.value.split(':'); setSort({ key: key as AssetSortKey, dir: dir === '1' ? 1 : -1 }) }} className="h-9 border border-border bg-background px-2 text-xs">
                <option value="updated:-1">Newest first</option><option value="updated:1">Oldest first</option><option value="name:1">Name A–Z</option><option value="name:-1">Name Z–A</option><option value="size:-1">Largest first</option><option value="category:1">Category</option>
              </Dropdown>
              <div className="flex border border-border" role="group" aria-label="View">
                <button type="button" aria-pressed={view === 'list'} aria-label="List view" onClick={() => setView('list')} className={cn('p-2', view === 'list' && 'bg-brand text-white')}><List className="size-4" /></button>
                <button type="button" aria-pressed={view === 'grid'} aria-label="Grid view" onClick={() => setView('grid')} className={cn('p-2', view === 'grid' && 'bg-brand text-white')}><LayoutGrid className="size-4" /></button>
              </div>
            </div>
          </div>

          {chosen.length ? (
            <div className="flex flex-wrap items-center gap-3 border-b border-border bg-muted/30 px-5 py-2.5 text-sm">
              <span className="font-medium">{chosen.length} selected</span>
              {canEdit ? <>
                <Dropdown aria-label="Move to category" value={moveCategory} onChange={(event) => { setMoveCategory(event.target.value); if (event.target.value !== 'Custom Assets') setMoveCollection('') }} className="h-9 border border-border bg-background px-2 text-xs">{ASSET_CATEGORIES.map((name) => <option key={name} value={name}>{name}</option>)}</Dropdown>
                {moveCategory === 'Custom Assets' ? <Dropdown aria-label="Move to collection" value={moveCollection} onChange={(event) => setMoveCollection(event.target.value)} className="h-9 border border-border bg-background px-2 text-xs"><option value="">No collection</option>{collections.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Dropdown> : null}
                <button type="button" disabled={working} onClick={() => run(() => moveAssetsAction(clientId, items(chosen), moveCategory, moveCollection || null))} className="h-9 border border-border px-3 text-xs font-semibold disabled:opacity-60">Move</button>
              </> : null}
              {canDelete ? <button type="button" disabled={working} onClick={() => { if (window.confirm(`Archive ${chosen.length} asset${chosen.length === 1 ? '' : 's'}? They leave this list; the stored files are kept.`)) run(() => archiveAssetsAction(clientId, items(chosen))) }} className="h-9 border border-destructive/40 px-3 text-xs font-semibold text-destructive disabled:opacity-60">Archive</button> : null}
              <button type="button" onClick={() => setSelected(new Set())} className="text-xs font-semibold">Clear</button>
            </div>
          ) : null}
          {notice ? <div className="border-b border-border px-5 py-2"><Feedback state={notice} /></div> : null}

          {rows.length === 0 ? <p className="px-5 py-8 text-sm text-muted-foreground">Nothing matches these filters.</p> : view === 'list' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead><tr className="bg-muted/30 text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  <th className="w-10 px-5 py-3"><input type="checkbox" aria-label="Select all on this page" checked={allOnPage} onChange={() => setSelected((current) => { const next = new Set(current); for (const asset of paged.items) { if (allOnPage) next.delete(asset.key); else next.add(asset.key) } return next })} /></th>
                  <th className="px-3 py-3">{sortHeader('name', 'Name')}</th><th className="px-3 py-3">{sortHeader('category', 'Category')}</th><th className="px-3 py-3">{sortHeader('type', 'Type')}</th><th className="px-3 py-3">{sortHeader('size', 'Size')}</th><th className="px-3 py-3">{sortHeader('updated', 'Updated')}</th><th className="px-3 py-3">Owner</th><th className="px-5 py-3"><span className="sr-only">Actions</span></th>
                </tr></thead>
                <tbody>{paged.items.map((asset) => (
                  <tr key={asset.key} className="border-t border-border">
                    <td className="px-5 py-3"><input type="checkbox" aria-label={`Select ${asset.name}`} checked={selected.has(asset.key)} onChange={() => toggle(asset.key)} /></td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-2"><TypeIcon asset={asset} />{asset.name}</span>{asset.kind === 'file' && asset.scanStatus === 'unscanned' ? <span className="ml-2 text-[0.6875rem] text-muted-foreground">Not scanned</span> : null}{asset.description ? <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">{asset.description}</p> : null}</td>
                    <td className="px-3 py-3 text-xs">{asset.category ?? UNCATEGORISED}{asset.collectionId ? ` · ${collections.find((c) => c.id === asset.collectionId)?.name ?? ''}` : ''}</td>
                    <td className="px-3 py-3 text-xs">{fileTypeName(asset)}</td><td className="px-3 py-3 text-xs text-muted-foreground">{formatBytes(asset.size)}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{formatDate(asset.updatedAt)}</td><td className="px-3 py-3 text-xs text-muted-foreground">{asset.owner ?? '—'}</td>
                    <td className="px-5 py-3">{rowActions(asset)}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          ) : (
            <ul className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">{paged.items.map((asset) => (
              <li key={asset.key} className="border border-border p-3">
                <div className="flex items-start justify-between gap-2"><span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium"><TypeIcon asset={asset} /><span className="truncate">{asset.name}</span></span><input type="checkbox" aria-label={`Select ${asset.name}`} checked={selected.has(asset.key)} onChange={() => toggle(asset.key)} /></div>
                <p className="mt-1 text-xs text-muted-foreground">{asset.category ?? UNCATEGORISED} · {fileTypeName(asset)} · {formatBytes(asset.size)}</p>
                <p className="text-xs text-muted-foreground">{formatDate(asset.updatedAt)}{asset.owner ? ` · ${asset.owner}` : ''}</p>
                <div className="mt-3">{rowActions(asset)}</div>
              </li>))}</ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <span>Showing {rows.length ? paged.current * size + 1 : 0}–{Math.min(rows.length, (paged.current + 1) * size)} of {rows.length} assets</span>
            <div className="flex items-center gap-2">
              <Dropdown aria-label="Per page" value={String(size)} onChange={(event) => { setSize(Number(event.target.value)); setPage(0) }} className="h-8 border border-border bg-background px-2 text-xs">{[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}</Dropdown>
              <button type="button" disabled={paged.current === 0} onClick={() => setPage(paged.current - 1)} className="border border-border px-3 py-1 disabled:opacity-50">Previous</button>
              <button type="button" disabled={paged.current >= paged.pages - 1} onClick={() => setPage(paged.current + 1)} className="border border-border px-3 py-1 disabled:opacity-50">Next</button>
            </div>
          </div>
        </> : <p className="px-5 py-10 text-center text-sm text-muted-foreground">No assets yet.{canCreate ? ' Use Add asset to upload a file, save a link or start a collection.' : ''}</p>}
      </WorkspaceSection>
      {previewing ? <Preview asset={previewing} onClose={() => setPreviewing(null)} /> : null}
    </div>
  )
}
