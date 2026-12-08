-- Client profile: domains, legal and compliance records, identifiers, agreements and commercial terms.
-- Additive only: no existing table or row changes except one new nullable column on clients. Files are not duplicated: a compliance
-- record or an agreement points at a row of public.documents (the Client Assets store). Nothing here stores a password or a secret.
-- Reads follow the client's own right (clients, view); agreements and terms are money, so they follow invoices, view.
-- Writes follow edit. There is no delete policy anywhere: records are archived.

alter table public.clients add column next_review_on date;

-- ---------------------------------------------------------------------------
create table public.client_domains (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  domain text not null check (length(trim(domain)) between 3 and 253),
  purpose text not null default 'Primary Website' check (length(trim(purpose)) > 0),
  registrar text,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  expires_on date,
  -- Our own note of the preference. It does not switch anything on at the registrar.
  auto_renew boolean not null default false,
  owner_id uuid,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);
create unique index client_domains_unique on public.client_domains(client_id, lower(domain)) where archived_at is null;
create index client_domains_client_idx on public.client_domains(client_id, organization_id) where archived_at is null;

create table public.client_infrastructure (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  dns_provider text,
  hosting_provider text,
  hosting_region text,
  ssl_status text check (ssl_status is null or ssl_status in ('Active', 'Expiring', 'Expired', 'None')),
  ssl_expires_on date,
  email_provider text,
  mx_records text,
  dns_notes text,
  dashboard_url text check (dashboard_url is null or dashboard_url ~* '^https?://'),
  updated_at timestamptz not null default now(),
  unique (client_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);

-- ---------------------------------------------------------------------------
create table public.compliance_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  category text not null default 'Other' check (category in ('Corporate', 'Licences', 'Compliance', 'Tax', 'Policies', 'Other')),
  -- Uploading a document does not make a client compliant: a record starts Unverified until somebody checks it.
  status text not null default 'Unverified' check (status in ('Verified', 'Unverified', 'Non-compliant', 'Not applicable')),
  issued_on date,
  expires_on date,
  owner_id uuid,
  document_id uuid,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expires_on is null or issued_on is null or expires_on >= issued_on),
  unique (id, organization_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade,
  foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete set null (document_id)
);
create index compliance_records_client_idx on public.compliance_records(client_id, organization_id) where archived_at is null;

create table public.client_identifiers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  kind text not null check (kind in ('CIPC registration', 'Tax reference', 'VAT registration', 'Other')),
  label text not null default '',
  value text not null check (length(trim(value)) > 0),
  updated_at timestamptz not null default now(),
  unique (client_id, kind, label),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);

-- ---------------------------------------------------------------------------
create table public.client_agreements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  kind text not null default 'Service' check (kind in ('Growth partnership', 'Retainer', 'Implementation', 'Consulting', 'Service', 'Other')),
  contract_value numeric(14,2) check (contract_value is null or contract_value >= 0),
  currency text not null default 'ZAR' check (char_length(currency) = 3),
  starts_on date,
  ends_on date,
  status text not null default 'Draft' check (status in ('Draft', 'Active', 'Expired', 'Terminated')),
  document_id uuid,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on),
  unique (id, organization_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade,
  foreign key (document_id, organization_id) references public.documents(id, organization_id) on delete set null (document_id)
);
create index client_agreements_client_idx on public.client_agreements(client_id, organization_id) where archived_at is null;

create table public.client_commercial_terms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  engagement_model text,
  monthly_retainer numeric(14,2) check (monthly_retainer is null or monthly_retainer >= 0),
  implementation_fee numeric(14,2) check (implementation_fee is null or implementation_fee >= 0),
  billing_cycle text,
  vat_treatment text,
  payment_terms text,
  updated_at timestamptz not null default now(),
  unique (client_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);

-- ---------------------------------------------------------------------------
do $$
declare
  spec record;
begin
  for spec in
    select * from (values
      ('client_domains', 'clients', true), ('client_infrastructure', 'clients', false), ('compliance_records', 'clients', true),
      ('client_identifiers', 'clients', false), ('client_agreements', 'invoices', true), ('client_commercial_terms', 'invoices', false)
    ) as t(tbl, module, archivable)
  loop
    execute format('alter table public.%I enable row level security', spec.tbl);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member_of(organization_id) and public.has_right(organization_id, %L, ''view''))', spec.tbl || '_select', spec.tbl, spec.module);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_member_of(organization_id) and public.has_right(organization_id, %L, ''edit''))', spec.tbl || '_insert', spec.tbl, spec.module);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_member_of(organization_id) and public.has_right(organization_id, %L, ''edit'')) with check (public.is_member_of(organization_id) and public.has_right(organization_id, %L, ''edit''))', spec.tbl || '_update', spec.tbl, spec.module, spec.module);
    execute format('revoke all on public.%I from anon', spec.tbl);
    execute format('grant select, insert, update on public.%I to authenticated', spec.tbl);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', spec.tbl || '_set_updated_at', spec.tbl);
    execute format('create trigger %I after insert or update on public.%I for each row execute function public.record_audit_event()', spec.tbl || '_audit', spec.tbl);
  end loop;
end $$;
