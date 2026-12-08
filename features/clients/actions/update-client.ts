'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { rightDenied } from '@/features/rights/server'
import { getSessionContext } from '@/lib/auth/get-session-context'
import { createServerSupabase } from '@/lib/supabase/server'
import { clientInputSchema } from '../schemas/client'

export async function updateClientAction(id: string, _prev: { error?: string } | undefined, formData: FormData) {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return { error: denied }
  const parsed = clientInputSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { organization } = await getSessionContext()
  const supabase = await createServerSupabase()

  const { error } = await supabase.from('clients').update({
    name: parsed.data.name,
    industry: parsed.data.industry,
    website: parsed.data.website,
    contact_name: parsed.data.contactName,
    contact_email: parsed.data.contactEmail,
    contact_phone: parsed.data.contactPhone,
    billing_email: parsed.data.billingEmail,

    // These columns are not in types/database.ts until the types are regenerated; the cast keeps the typed insert compiling.
    ...({
      address_line1: parsed.data.addressLine1,
      address_line2: parsed.data.addressLine2,
      city: parsed.data.city,
      postal_code: parsed.data.postalCode,
      country: parsed.data.country,
      vat_number: parsed.data.vatNumber,
      next_review_on: parsed.data.nextReviewOn,
    } as {}),
    notes: parsed.data.notes,
    status: parsed.data.status,
    health: parsed.data.health,
    engagement_type: parsed.data.engagementType,
  }).eq('organization_id', organization.id).eq('id', id)

  if (error) return { error: 'The client could not be updated.' }

  revalidatePath('/operations/clients')
  revalidatePath(`/operations/clients/${id}`)
  redirect(`/operations/clients/${id}`)
}
