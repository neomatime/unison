'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { WorkspaceHeader } from '@/components/shared/workspace-header'
import { EntitySelectField, SelectField, TextAreaField, TextField } from '@/components/ui/form-fields'
import { FormError, FormFooter, FormSection } from '@/components/ui/form-layout'
import type { ClientRecord } from '../queries/get-client'
import { ENGAGEMENT_LABELS } from '../engagement'

type ActionState = { error?: string } | undefined
type ClientFormAction = (prevState: ActionState, formData: FormData) => Promise<ActionState>

const statusOptions = ['Onboarding', 'Active', 'Archived'] as const
const healthOptions = ['New', 'Healthy', 'Watch', 'Stable', 'At Risk'] as const
const engagementOptions = Object.entries(ENGAGEMENT_LABELS).map(([id, name]) => ({ id, name }))

export function ClientForm({ mode, client, action }: { mode: 'create' | 'edit'; client?: ClientRecord; action: ClientFormAction }) {
  const [state, formAction, pending] = useActionState(action, undefined)
  // The billing columns are not in the generated database types yet, so read them untyped.
  const billing = client as unknown as Record<string, string | null> | undefined
  const backHref = client ? `/operations/clients/${client.id}` : '/operations/clients'

  return <>
    <WorkspaceHeader
      category="Operations"
      parent={{ label: 'Clients', href: '/operations/clients' }}
      title={mode === 'create' ? 'Create Client' : `Edit ${client?.name ?? 'Client'}`}
      description={mode === 'create' ? 'Add a new client to UNISON.' : 'Update this client’s record.'}
    />
    <Link href={backHref} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
      Back to {client ? client.name : 'Clients'}
    </Link>

    <form action={formAction} className="mx-auto max-w-5xl space-y-5">
      <FormSection title="Company information" description="Core details for this client record.">
        <TextField name="name" label="Company name" required defaultValue={client?.name} />
        <TextField name="industry" label="Industry" defaultValue={client?.industry} />
        <TextField name="website" label="Website" defaultValue={client?.website} />
        <EntitySelectField name="engagementType" label="Primary engagement" options={engagementOptions} defaultValue={client?.engagement_type} emptyLabel="Not set" />
      </FormSection>

      <FormSection title="Primary contact" description="The main relationship contact for this client.">
        <TextField name="contactName" label="Contact name" defaultValue={client?.contact_name} />
        <TextField name="contactEmail" label="Contact email" type="email" defaultValue={client?.contact_email} />
        <TextField name="contactPhone" label="Contact phone" type="tel" defaultValue={client?.contact_phone} />
        <TextField name="billingEmail" label="Billing email" type="email" defaultValue={client?.billing_email} />
        {mode === 'edit' ? <TextField name="nextReviewOn" label="Next review date" type="date" defaultValue={(client as { next_review_on?: string | null } | undefined)?.next_review_on} /> : null}
      </FormSection>

      <FormSection title="Billing address and VAT" description="Printed on quotes and invoices. Copied onto a document when it is sent or issued.">
        <TextField name="addressLine1" label="Address line 1" defaultValue={billing?.address_line1} />
        <TextField name="addressLine2" label="Address line 2" defaultValue={billing?.address_line2} />
        <TextField name="city" label="City" defaultValue={billing?.city} />
        <TextField name="postalCode" label="Postal code" defaultValue={billing?.postal_code} />
        <TextField name="country" label="Country" defaultValue={billing?.country} />
        <TextField name="vatNumber" label="VAT number" defaultValue={billing?.vat_number} />
      </FormSection>

      <FormSection title="Status and health" description="Drives where this client appears across the workspace.">
        <SelectField name="status" label="Status" options={statusOptions} defaultValue={client?.status ?? 'Onboarding'} />
        <SelectField name="health" label="Client health" options={healthOptions} defaultValue={client?.health ?? 'New'} />
        <TextAreaField
          name="notes"
          label="Notes"
          defaultValue={client?.notes}
          placeholder="Add relevant context and internal notes"
          className="md:col-span-2"
        />
      </FormSection>

      <FormError message={state?.error} />

      <FormFooter
        cancelHref={backHref}
        submitLabel={mode === 'create' ? 'Create Client' : 'Save Changes'}
        pending={pending}
      />
    </form>
  </>
}
