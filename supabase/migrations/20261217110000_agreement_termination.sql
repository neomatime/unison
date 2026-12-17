-- Ending a client agreement: a request with a reason and an effective date, then an approval. One request at a time per agreement.
-- Until 15 January 2027 the person who asked may also approve (the review exception); after that a second person is required.
-- A plain status change to Terminated is no longer possible: only an approved request can do it. Nothing here is sent anywhere.

alter table public.agreements add column terminated_on date;

create table public.agreement_terminations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agreement_id uuid not null,
  reason text not null check (length(trim(reason)) between 3 and 500),
  effective_date date not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'applied', 'rejected', 'cancelled')),
  requested_by uuid not null default auth.uid(),
  requested_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  decision_note text check (decision_note is null or length(decision_note) <= 500),
  foreign key (agreement_id, organization_id) references public.agreements(id, organization_id) on delete restrict
);
create unique index agreement_terminations_one_open_idx on public.agreement_terminations (agreement_id) where status = 'pending';
create index agreement_terminations_agreement_idx on public.agreement_terminations (agreement_id, requested_at desc);

alter table public.agreement_terminations enable row level security;
create policy agreement_terminations_select on public.agreement_terminations for select to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'view'));
-- Written only by the two functions below.
revoke all on public.agreement_terminations from anon, authenticated;
grant select on public.agreement_terminations to authenticated;
create trigger agreement_terminations_audit after insert or update on public.agreement_terminations
  for each row execute function public.record_audit_event();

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
    -- Ending an agreement goes through an approved termination request, never a plain status change.
    if new.status = 'Terminated' and not exists (
      select 1 from public.agreement_terminations t
      where t.agreement_id = new.id and t.organization_id = new.organization_id and t.status = 'approved'
    ) then
      raise exception 'An agreement is ended through an approved termination request.' using errcode = '23514';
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

create or replace function public.request_agreement_termination(p_agreement_id uuid, p_reason text, p_effective_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_agreement public.agreements%rowtype;
  v_id uuid;
begin
  select * into v_agreement from public.agreements where id = p_agreement_id and archived_at is null;
  if v_agreement.id is null or not public.is_member_of(v_agreement.organization_id) then raise exception 'Agreement not found.'; end if;
  if not public.has_right(v_agreement.organization_id, 'agreements', 'edit') then raise exception 'You do not have permission to do that.' using errcode = '42501'; end if;
  if v_agreement.status <> 'Active' then raise exception 'Only an active agreement can be ended.' using errcode = '23514'; end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Give a reason.' using errcode = '23514'; end if;
  if p_effective_date is null or p_effective_date < current_date or p_effective_date > current_date + 90 then
    raise exception 'The end date must be today or within the next 90 days.' using errcode = '23514';
  end if;
  insert into public.agreement_terminations (organization_id, agreement_id, reason, effective_date)
  values (v_agreement.organization_id, v_agreement.id, trim(p_reason), p_effective_date)
  returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'This agreement already has a termination request waiting for a decision.' using errcode = '23505';
end $$;

create or replace function public.decide_agreement_termination(p_termination_id uuid, p_approve boolean, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_req public.agreement_terminations%rowtype;
begin
  select * into v_req from public.agreement_terminations where id = p_termination_id for update;
  if v_req.id is null or not public.is_member_of(v_req.organization_id) then raise exception 'Request not found.'; end if;
  if not public.has_right(v_req.organization_id, 'agreements', 'approve') then raise exception 'Deciding needs the Approve right.' using errcode = '42501'; end if;
  if v_req.status <> 'pending' then raise exception 'This request has already been decided.' using errcode = '23514'; end if;
  if not p_approve and length(trim(coalesce(p_note, ''))) < 3 then raise exception 'Give a reason for rejecting.' using errcode = '23514'; end if;
  -- The review exception: one person may do both until 15 January 2027. After that it takes two.
  if p_approve and v_req.requested_by = auth.uid() and current_date > date '2027-01-15' then
    raise exception 'A second person must approve this request.' using errcode = '42501';
  end if;

  if not p_approve then
    update public.agreement_terminations set status = 'rejected', decided_by = auth.uid(), decided_at = now(), decision_note = trim(p_note) where id = v_req.id;
    return 'rejected';
  end if;

  update public.agreement_terminations set status = 'approved', decided_by = auth.uid(), decided_at = now(), decision_note = nullif(trim(coalesce(p_note, '')), '') where id = v_req.id;
  update public.agreements set status = 'Terminated', terminated_on = v_req.effective_date
    where id = v_req.agreement_id and organization_id = v_req.organization_id and status = 'Active';
  if not found then raise exception 'The agreement is no longer active.' using errcode = '23514'; end if;
  update public.agreement_terminations set status = 'applied' where id = v_req.id;
  return 'applied';
end $$;

create or replace function public.cancel_agreement_termination(p_termination_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_req public.agreement_terminations%rowtype;
begin
  select * into v_req from public.agreement_terminations where id = p_termination_id for update;
  if v_req.id is null or not public.is_member_of(v_req.organization_id) then raise exception 'Request not found.'; end if;
  if not public.has_right(v_req.organization_id, 'agreements', 'edit') then raise exception 'You do not have permission to do that.' using errcode = '42501'; end if;
  if v_req.status <> 'pending' then raise exception 'Only a waiting request can be withdrawn.' using errcode = '23514'; end if;
  update public.agreement_terminations set status = 'cancelled', decided_by = auth.uid(), decided_at = now() where id = v_req.id;
end $$;

revoke all on function public.request_agreement_termination(uuid, text, date) from public, anon;
revoke all on function public.decide_agreement_termination(uuid, boolean, text) from public, anon;
revoke all on function public.cancel_agreement_termination(uuid) from public, anon;
grant execute on function public.request_agreement_termination(uuid, text, date) to authenticated;
grant execute on function public.decide_agreement_termination(uuid, boolean, text) to authenticated;
grant execute on function public.cancel_agreement_termination(uuid) to authenticated;
