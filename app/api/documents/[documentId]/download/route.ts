import { NextResponse } from 'next/server'

import { canOpen } from '@/features/clients/scan-model'
import { myRight } from '@/features/rights/server'
import { getSessionContext } from '@/lib/auth/get-session-context'
import { createServerSupabase } from '@/lib/supabase/server'

export async function GET(request: Request, { params }: { params: Promise<{ documentId: string }> }) {
  try {
    const { organization } = await getSessionContext()
    const { documentId } = await params
    const supabase = await createServerSupabase()
    const { data: document, error } = await (supabase as any)
      .from('documents')
      .select('storage_bucket,storage_path,linked_record_type,scan_status')
      .eq('organization_id', organization.id)
      .eq('id', documentId)
      .is('archived_at', null)
      .maybeSingle()
    if (error) return NextResponse.json({ message: error.message }, { status: 422 })
    if (!document) return NextResponse.json({ message: 'Document not found.' }, { status: 404 })

    // A file that is waiting for a scan, failed its scan or was found infected is not handed out.
    if (!canOpen(document.scan_status)) return NextResponse.json({ message: 'This file has not passed its virus scan, so it cannot be opened.' }, { status: 403 })
    // A client's files follow the client's own right; other documents keep the organisation-wide rule.
    if (document.linked_record_type === 'clients' && !(await myRight('clients', 'view'))) return NextResponse.json({ message: 'You do not have permission to open this file.' }, { status: 403 })
    const { data, error: signedUrlError } = await supabase.storage
      .from(document.storage_bucket)
      .createSignedUrl(document.storage_path, 60, new URL(request.url).searchParams.get('download') === '1' ? { download: true } : undefined)
    if (signedUrlError) return NextResponse.json({ message: signedUrlError.message }, { status: 422 })
    return NextResponse.redirect(data.signedUrl, { status: 307 })
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : 'The document could not be downloaded.' }, { status: 500 })
  }
}
