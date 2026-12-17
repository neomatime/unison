-- Client Agreements: the agreement record itself. Additive: one new table, nothing existing is changed.
-- Renewals, amendments, documents, credits and delivery stay simulated in the app for now; they are not stored here.
-- Reads and writes go through row-level security on the new "agreements" rights area, like every other CRM table.
-- Pricing and the catalogue still come from the app (LOGIC ONE is not connected), so the server recomputes the money on save.

create table public.agreements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null check (reference ~ '^HIM-AGR-[0-9]{4,}$'),
  client_id uuid not null,
  engagement text not null check (engagement in ('signature', 'growth', 'private', 'reserve', 'project')),
  status text not null default 'Pending Internal Approval'
    check (status in ('Draft', 'Pending Internal Approval', 'Approved', 'Pending Client Signature', 'Signed', 'Active', 'Renewed', 'Expired', 'Terminated')),
  -- Project engagements carry no retainer and no recurring credits, so both stay null for them.
  monthly_retainer numeric(14, 2) check (monthly_retainer is null or monthly_retainer >= 0),
  monthly_credits integer check (monthly_credits is null or monthly_credits >= 0),
  implementation_fee numeric(14, 2) not null default 0 check (implementation_fee >= 0),
  discount numeric(14, 2) not null default 0 check (discount >= 0),
  credit_rate numeric(14, 2) not null check (credit_rate >= 0),
  start_date date not null,
  months integer not null check (months between 1 and 120),
  end_date date not null,
  manager text not null check (length(trim(manager)) between 1 and 120),
  commercial_owner text not null check (length(trim(commercial_owner)) between 1 and 120),
  billing_cycle text not null check (length(trim(billing_cycle)) between 1 and 60),
  payment_terms text not null check (length(trim(payment_terms)) between 1 and 60),
  renewal_method text not null check (length(trim(renewal_method)) between 1 and 80),
  notice_days integer not null check (notice_days between 0 and 365),
  template text not null check (length(trim(template)) between 1 and 160),
  rule_version text not null check (length(trim(rule_version)) between 1 and 80),
  services jsonb not null default '[]'::jsonb check (jsonb_typeof(services) = 'array'),
  pricing_exception text check (pricing_exception is null or length(pricing_exception) <= 500),
  signed_on date,
  created_by uuid default auth.uid(),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agreements_dates check (end_date >= start_date),
  unique (id, organization_id),
  unique (organization_id, reference),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete restrict
);
create index agreements_org_status_idx on public.agreements (organization_id, status) where archived_at is null;
create index agreements_client_idx on public.agreements (client_id, organization_id) where archived_at is null;

-- References run HIM-AGR-0001, 0002, ... per organisation. The lock keeps two simultaneous saves from taking the same number.
create or replace function private.agreements_set_reference() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  next_number integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('agreements:' || new.organization_id::text, 0));
  select coalesce(max(substring(a.reference from '[0-9]+$')::integer), 0) + 1 into next_number
    from public.agreements a where a.organization_id = new.organization_id;
  new.reference := 'HIM-AGR-' || lpad(next_number::text, 4, '0');
  return new;
end $$;

-- Defence in depth behind the app's own checks: a signed or later agreement keeps its commercial terms (changes go through an
-- amendment), the status only moves along the agreed lifecycle, and a new agreement can only start as Draft or Pending Internal Approval.
create or replace function private.agreements_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  allowed text[];
begin
  if tg_op = 'INSERT' then
    if new.status not in ('Draft', 'Pending Internal Approval') then
      raise exception 'A new agreement starts as Draft or Pending Internal Approval.' using errcode = '23514';
    end if;
    new.signed_on := null;
    return new;
  end if;

  if new.status is distinct from old.status then
    allowed := case old.status
      when 'Draft' then array['Pending Internal Approval']
      when 'Pending Internal Approval' then array['Approved', 'Draft']
      when 'Approved' then array['Pending Client Signature']
      when 'Pending Client Signature' then array['Signed']
      when 'Signed' then array['Active']
      when 'Active' then array['Renewed', 'Expired', 'Terminated']
      else array[]::text[]
    end;
    if not (new.status = any (allowed)) then
      raise exception 'An agreement cannot move from % to %.', old.status, new.status using errcode = '23514';
    end if;
    -- Recording an internal approval needs the Approve right, whoever makes the change, not only through the app.
    if new.status = 'Approved' and not public.has_right(new.organization_id, 'agreements', 'approve') then
      raise exception 'Recording an approval needs the Approve right.' using errcode = '42501';
    end if;
    if new.status = 'Signed' and new.signed_on is null then new.signed_on := current_date; end if;
  end if;

  if old.status in ('Signed', 'Active', 'Renewed', 'Expired', 'Terminated') and (
       (new.client_id, new.engagement, new.monthly_retainer, new.monthly_credits, new.implementation_fee, new.discount, new.credit_rate,
        new.start_date, new.months, new.end_date, new.services, new.template, new.signed_on)
       is distinct from
       (old.client_id, old.engagement, old.monthly_retainer, old.monthly_credits, old.implementation_fee, old.discount, old.credit_rate,
        old.start_date, old.months, old.end_date, old.services, old.template, old.signed_on)) then
    raise exception 'A signed agreement cannot be edited. Use an amendment.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger agreements_set_reference before insert on public.agreements for each row execute function private.agreements_set_reference();
create trigger agreements_guard before insert or update on public.agreements for each row execute function private.agreements_guard();
create trigger agreements_set_updated_at before update on public.agreements for each row execute function public.set_updated_at();
create trigger agreements_audit after insert or update on public.agreements for each row execute function public.record_audit_event();

alter table public.agreements enable row level security;
create policy agreements_select on public.agreements for select to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'view'));
create policy agreements_insert on public.agreements for insert to authenticated
  with check (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'create'));
-- Moving an agreement forward is an approval; editing details is an edit. The app asks for the right one; this allows either.
create policy agreements_update on public.agreements for update to authenticated
  using (public.is_member_of(organization_id) and (public.has_right(organization_id, 'agreements', 'edit') or public.has_right(organization_id, 'agreements', 'approve')))
  with check (public.is_member_of(organization_id) and (public.has_right(organization_id, 'agreements', 'edit') or public.has_right(organization_id, 'agreements', 'approve')));
revoke all on public.agreements from anon;
grant select, insert, update on public.agreements to authenticated;
