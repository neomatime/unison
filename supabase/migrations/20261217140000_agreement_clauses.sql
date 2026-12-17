-- Agreement clauses and the agreement document.
-- 1. The Terms library can hold clauses for agreements (applies_to 'agreement') and those clauses may use agreement placeholders.
-- 2. agreement_clauses: the clauses written on one agreement, in order. Editable only while the agreement is a Draft.
-- 3. agreement_document_versions: the frozen document that went out for signature. Insert-only, so what the client received
--    can never change. An agreement cannot be sent for signature without one.

alter table public.terms_templates drop constraint if exists terms_templates_applies_to_check;
alter table public.terms_templates add constraint terms_templates_applies_to_check check (applies_to in ('quote', 'invoice', 'both', 'agreement'));

-- Keep this list equal to features/terms/placeholders.ts (tests/unit/terms-seed.test.ts checks it).
create or replace function private.terms_text_valid(p_text text) returns boolean
language sql immutable set search_path = '' as $$
  select position('{{' in rest) = 0 and position('}}' in rest) = 0
  from (
    select regexp_replace(coalesce(p_text, ''), '\{\{(monthly_fee|monthly_credits|initiative_limit|valid_days|payment_days|client_name|agreement_reference|plan_name|start_date|end_date|term_months|notice_days)\}\}', '', 'g') as rest
  ) as s
$$;

create or replace function public.create_terms_template(p_org uuid, p_target_kind text, p_target_key text, p_applies_to text, p_title text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_key text := nullif(btrim(coalesce(p_target_key, '')), '');
  v_title text := btrim(coalesce(p_title, ''));
begin
  perform private.terms_admin(p_org);
  if coalesce(p_target_kind, '') not in ('company', 'retainer', 'project', 'support')
     or coalesce(p_applies_to, '') not in ('quote', 'invoice', 'both', 'agreement')
     or (p_target_kind = 'company') <> (v_key is null)
     or (v_key is not null and v_key !~ '^[a-z0-9_]{1,60}$')
     or char_length(v_title) not between 1 and 200 then
    raise exception 'TERMS_TARGET_INVALID' using errcode = '22023';
  end if;
  insert into public.terms_templates (organization_id, target_kind, target_key, applies_to, title)
  values (p_org, p_target_kind, v_key, p_applies_to, v_title)
  returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'TERMS_TEMPLATE_EXISTS' using errcode = '23505';
end $$;

-- The company wide agreement wording gets its template here, with no version yet: an owner or admin writes and approves it in
-- Settings, Terms. (Company templates are seeded, not created by hand. This holds no wording of its own.)
insert into public.terms_templates (organization_id, target_kind, target_key, applies_to, title)
select o.id, 'company', null, 'agreement', 'Company terms: agreements' from public.organizations o
on conflict do nothing;

create table public.agreement_clauses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agreement_id uuid not null,
  position integer not null check (position >= 1),
  body text not null check (length(trim(body)) between 3 and 4000),
  source_template_id uuid,
  source_version_id uuid,
  source_version integer,
  edited boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (agreement_id, organization_id) references public.agreements(id, organization_id) on delete restrict
);
create index agreement_clauses_agreement_idx on public.agreement_clauses (agreement_id, position);

-- Only a Draft agreement's clauses change. A clause taken from the library is marked edited when its wording changes.
create or replace function private.agreement_clauses_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_agreement uuid := coalesce(new.agreement_id, old.agreement_id);
  v_org uuid := coalesce(new.organization_id, old.organization_id);
  v_status text;
begin
  select status into v_status from public.agreements where id = v_agreement and organization_id = v_org;
  if v_status is distinct from 'Draft' then
    raise exception 'Clauses can only be changed while the agreement is a Draft. Return it to draft first.' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_op = 'INSERT' then
    new.edited := false;
    return new;
  end if;
  if (new.agreement_id, new.organization_id, new.source_template_id, new.source_version_id, new.source_version)
     is distinct from (old.agreement_id, old.organization_id, old.source_template_id, old.source_version_id, old.source_version) then
    raise exception 'A clause cannot be moved to another agreement or change its source.' using errcode = '23514';
  end if;
  new.edited := old.edited or (old.source_version_id is not null and new.body is distinct from old.body);
  return new;
end $$;

create trigger agreement_clauses_guard before insert or update or delete on public.agreement_clauses for each row execute function private.agreement_clauses_guard();
create trigger agreement_clauses_set_updated_at before update on public.agreement_clauses for each row execute function public.set_updated_at();
create trigger agreement_clauses_audit after insert or update or delete on public.agreement_clauses for each row execute function public.record_audit_event();

alter table public.agreement_clauses enable row level security;
create policy agreement_clauses_select on public.agreement_clauses for select to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'view'));
create policy agreement_clauses_insert on public.agreement_clauses for insert to authenticated
  with check (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit'));
create policy agreement_clauses_update on public.agreement_clauses for update to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit'))
  with check (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit'));
create policy agreement_clauses_delete on public.agreement_clauses for delete to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit'));
revoke all on public.agreement_clauses from anon, authenticated;
grant select, insert, update, delete on public.agreement_clauses to authenticated;

create table public.agreement_document_versions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agreement_id uuid not null,
  version integer not null check (version >= 1),
  content jsonb not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (agreement_id, version),
  foreign key (agreement_id, organization_id) references public.agreements(id, organization_id) on delete restrict
);

create or replace function private.agreement_document_versions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'A frozen agreement document cannot be changed.' using errcode = '23514';
  end if;
  if jsonb_typeof(new.content) <> 'object' or jsonb_typeof(new.content -> 'clauses') <> 'array' or jsonb_array_length(new.content -> 'clauses') = 0 then
    raise exception 'An agreement document needs at least one clause.' using errcode = '23514';
  end if;
  new.version := coalesce((select max(v.version) from public.agreement_document_versions v where v.agreement_id = new.agreement_id), 0) + 1;
  return new;
end $$;
create trigger agreement_document_versions_guard before insert or update or delete on public.agreement_document_versions for each row execute function private.agreement_document_versions_guard();
create trigger agreement_document_versions_audit after insert on public.agreement_document_versions for each row execute function public.record_audit_event();

alter table public.agreement_document_versions enable row level security;
create policy agreement_document_versions_select on public.agreement_document_versions for select to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'view'));
create policy agreement_document_versions_insert on public.agreement_document_versions for insert to authenticated
  with check (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit'));
revoke all on public.agreement_document_versions from anon, authenticated;
grant select, insert on public.agreement_document_versions to authenticated;

-- An agreement cannot be sent for signature until its document has been frozen.
create or replace function private.agreements_send_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'Pending Client Signature' and old.status is distinct from new.status
     and not exists (select 1 from public.agreement_document_versions v where v.agreement_id = new.id and v.organization_id = new.organization_id) then
    raise exception 'Produce the agreement document before sending it for signature.' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger agreements_send_guard before update of status on public.agreements for each row execute function private.agreements_send_guard();
