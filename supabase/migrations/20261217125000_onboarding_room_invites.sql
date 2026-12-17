-- A record of each time someone in UNISON asked HiVE to invite a client contact into Room from an onboarding. The email is kept
-- because it is how the person is found again; nothing else about the contact is stored. Rows are written by the app after HiVE
-- answers, and never edited or deleted.
create table public.onboarding_room_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  onboarding_id uuid not null,
  agreement_id uuid not null,
  email text not null check (length(trim(email)) between 3 and 254),
  client_role text not null check (client_role in ('admin', 'member', 'viewer')),
  outcome text not null check (outcome in ('invited', 'added', 'email-failed', 'refused')),
  message text check (message is null or length(message) <= 300),
  invited_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (onboarding_id, organization_id) references public.client_onboardings(id, organization_id) on delete cascade,
  foreign key (agreement_id, organization_id) references public.agreements(id, organization_id) on delete restrict
);
create index onboarding_room_invites_onboarding_idx on public.onboarding_room_invites (onboarding_id, created_at desc);

alter table public.onboarding_room_invites enable row level security;
create policy onboarding_room_invites_select on public.onboarding_room_invites for select to authenticated
  using (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'view'));
create policy onboarding_room_invites_insert on public.onboarding_room_invites for insert to authenticated
  with check (public.is_member_of(organization_id) and public.has_right(organization_id, 'agreements', 'edit') and invited_by = auth.uid());
revoke all on public.onboarding_room_invites from anon, authenticated;
grant select, insert on public.onboarding_room_invites to authenticated;
