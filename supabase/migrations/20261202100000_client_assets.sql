-- Client Assets: one category per asset, custom collections, external links, and a few more permitted file types.
-- Additive: two nullable columns on documents (existing rows are untouched and show as Uncategorised until someone files them),
-- two new tables, and a wider mime allow-list on the private documents bucket. No executable, archive or script types are allowed.

create table public.client_asset_collections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 80),
  archived_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);
create unique index client_asset_collections_name on public.client_asset_collections(client_id, lower(name)) where archived_at is null;

alter table public.documents
  add column asset_category text check (asset_category is null or asset_category in ('Corporate & Legal','Brand & Identity','Digital Infrastructure','Financial Documents','Marketing & Media','Technology & Systems','Operational Resources','Strategy & Intelligence','Custom Assets')),
  add column collection_id uuid;
alter table public.documents
  add constraint documents_collection_fkey foreign key (collection_id, organization_id) references public.client_asset_collections(id, organization_id) on delete set null (collection_id);

create table public.client_asset_links (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 200),
  url text not null check (url ~* '^https?://[^\s]+$' and length(url) <= 2000),
  description text,
  asset_category text check (asset_category is null or asset_category in ('Corporate & Legal','Brand & Identity','Digital Infrastructure','Financial Documents','Marketing & Media','Technology & Systems','Operational Resources','Strategy & Intelligence','Custom Assets')),
  collection_id uuid,
  created_by uuid default auth.uid(),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade,
  foreign key (collection_id, organization_id) references public.client_asset_collections(id, organization_id) on delete set null (collection_id)
);
create index client_asset_links_client_idx on public.client_asset_links(client_id, organization_id) where archived_at is null;

do $$
declare t text;
begin
  foreach t in array array['client_asset_collections', 'client_asset_links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member_of(organization_id) and public.has_right(organization_id, ''clients'', ''view''))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_member_of(organization_id) and public.has_right(organization_id, ''clients'', ''edit''))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_member_of(organization_id) and public.has_right(organization_id, ''clients'', ''edit'')) with check (public.is_member_of(organization_id) and public.has_right(organization_id, ''clients'', ''edit''))', t || '_update', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
    execute format('create trigger %I after insert or update on public.%I for each row execute function public.record_audit_event()', t || '_audit', t);
  end loop;
end $$;

update storage.buckets set allowed_mime_types = array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/csv', 'text/plain',
  'image/png', 'image/jpeg', 'image/webp',
  'video/mp4', 'audio/mpeg', 'audio/wav'
]::text[] where id = 'documents';
