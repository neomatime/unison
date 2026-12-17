-- The documents an agreement needs before the client can be onboarded: a register, not a file store. Each row says what is
-- required, whether it is mandatory, and once it arrives, which version it is and where the signed copy is kept. Files are not
-- uploaded here yet. Moving a document to Approved needs the Approve right, in the database as well as in the app.
-- Rows are archived, never deleted.

create table public.agreement_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agreement_id uuid not null,
  title text not null check (length(trim(title)) between 3 and 160),
  doc_type text not null check (doc_type in ('Agreement', 'Schedule', 'Supporting', 'Addendum', 'Renewal')),
  mandatory boolean not null default true,
  status text not null default 'Required' check (status in ('Required', 'Received', 'Approved', 'Rejected')),
  version text check (version is null or length(trim(version)) between 1 and 40),
  location_note text check (location_note is null or length(trim(location_note)) between 3 and 300),
  decision_note text check (decision_note is null or length(decision_note) <= 500),
  received_on date,
  decided_by uuid,
  decided_at timestamptz,
  created_by uuid default auth.uid(),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (agreement_id, organization_id) references public.agreements(id, organization_id) on delete restrict
);
create unique index agreement_documents_title_idx on public.agreement_documents (agreement_id, lower(trim(title))) where archived_at is null;
create index agreement_documents_agreement_idx on public.agreement_documents (agreement_id) where archived_at is null;

create or replace function private.agreement_documents_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  allowed text[];
begin
  if tg_op = 'INSERT' then
    new.status := 'Required';
    new.version := null; new.location_note := null; new.received_on := null; new.decided_by := null; new.decided_at := null; new.decision_note := null;
    return new;
  end if;

  if (new.agreement_id, new.organization_id, new.created_by) is distinct from (old.agreement_id, old.organization_id, old.created_by) then
    raise exception 'A document cannot be moved to another agreement.' using errcode = '23514';
  end if;

  if new.status is distinct from old.status then
    allowed := case old.status
      when 'Required' then array['Received']
      when 'Received' then array['Approved', 'Rejected']
      when 'Rejected' then array['Received']
      when 'Approved' then array['Received']
      else array[]::text[]
    end;
    if not (new.status = any (allowed)) then
      raise exception 'A document cannot move from % to %.', old.status, new.status using errcode = '23514';
    end if;
    if new.status = 'Received' and (new.version is null or new.location_note is null) then
      raise exception 'Say which version arrived and where the copy is kept.' using errcode = '23514';
    end if;
    if new.status = 'Received' then new.received_on := coalesce(new.received_on, current_date); end if;
    if (new.status in ('Approved', 'Rejected') or old.status = 'Approved') and not public.has_right(new.organization_id, 'agreements', 'approve') then
      raise exception 'Deciding on a document needs the Approve right.' using errcode = '42501';
    end if;
    if new.status in ('Approved', 'Rejected') then
      new.decided_by := auth.uid(); new.decided_at := now();
      if new.status = 'Rejected' and length(trim(coalesce(new.decision_note, ''))) < 3 then
        raise exception 'Give a reason for rejecting.' using errcode = '23514';
      end if;
    elsif new.status = 'Received' then
      new.decided_by := null; new.decided_at := null; new.decision_note := null;
    end if;
  elsif old.status = 'Approved' and (new.version, new.location_note, new.title, new.mandatory) is distinct from (old.version, old.location_note, old.title, old.mandatory) then
    raise exception 'An approved document is read-only. Send it back first.' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger agreement_documents_guard before insert or update on public.agreement_documents for each row execute function private.agreement_documents_guard();
create trigger agreement_documents_set_updated_at before update on public.agreement_documents for each row execute function public.set_updated_at();
create trigger agreement_documents_audit after insert or update on public.agreement_documents for each row execute function public.record_audit_event();

alter table public.agreement_documents enable row level security;
create policy agreement_documents_select on public.agreement_documents for select to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'view'));
create policy agreement_documents_insert on public.agreement_documents for insert to authenticated
  with check (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit'));
create policy agreement_documents_update on public.agreement_documents for update to authenticated
  using (public.is_member_of(organization_id) and (public.has_right(organization_id, 'agreements', 'edit') or public.has_right(organization_id, 'agreements', 'approve')))
  with check (public.is_member_of(organization_id) and (public.has_right(organization_id, 'agreements', 'edit') or public.has_right(organization_id, 'agreements', 'approve')));
revoke all on public.agreement_documents from anon, authenticated;
grant select, insert, update on public.agreement_documents to authenticated;
