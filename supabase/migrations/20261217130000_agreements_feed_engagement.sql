-- The agreement feed now also says which client an agreement is for, its engagement (signature, growth, private, reserve or project)
-- and its monthly credits, so HIVE can create its own matching agreement when one becomes Active. Still no prices, discounts,
-- services or contacts. Replaces the function from 20261217120000.

create or replace function public.get_agreements_for_api_key(
  p_key text,
  p_updated_since timestamptz default null,
  p_cursor uuid default null,
  p_limit integer default 200
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_key public.client_api_keys%rowtype;
  v_limit integer := least(greatest(coalesce(p_limit, 200), 1), 500);
  v_rows jsonb;
  v_total integer;
  v_last uuid;
begin
  select * into v_key
  from public.client_api_keys
  where key_hash = encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex')
    and revoked_at is null;
  if v_key.id is null then
    return null;
  end if;

  update public.client_api_keys set last_used_at = now() where id = v_key.id;

  with page as (
    select a.*
    from public.agreements a
    where a.organization_id = v_key.organization_id
      and a.archived_at is null
      and (p_updated_since is null or a.updated_at >= p_updated_since)
      and (p_cursor is null or a.id > p_cursor)
    order by a.id
    limit v_limit + 1
  ), shown as (
    select * from page order by id limit v_limit
  )
  select
    coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'reference', s.reference,
      'status', s.status,
      'startDate', s.start_date,
      'endDate', s.end_date,
      'terminatedOn', s.terminated_on,
      -- Enough for HIVE to set up its own working copy of an active retainer: which client, which plan, how many credits a month.
      -- No prices, discounts or services.
      'clientId', s.client_id,
      'engagement', s.engagement,
      'monthlyCredits', s.monthly_credits,
      -- Mandatory documents the agreement needs, and how many of them are approved. HIVE onboards a client only when they match.
      'documents', jsonb_build_object(
        'mandatory', (select count(*)::integer from public.agreement_documents d where d.agreement_id = s.id and d.organization_id = s.organization_id and d.archived_at is null and d.mandatory),
        'approved', (select count(*)::integer from public.agreement_documents d where d.agreement_id = s.id and d.organization_id = s.organization_id and d.archived_at is null and d.mandatory and d.status = 'Approved')
      ),
      'updatedAt', s.updated_at
    ) order by s.id), '[]'::jsonb),
    (select count(*)::integer from page),
    (select id from shown order by id desc limit 1)
  into v_rows, v_total, v_last
  from shown s;

  return jsonb_build_object(
    'agreements', v_rows,
    'nextCursor', case when v_total > v_limit then v_last else null end
  );
end;
$$;
revoke execute on function public.get_agreements_for_api_key(text, timestamptz, uuid, integer) from public;
grant execute on function public.get_agreements_for_api_key(text, timestamptz, uuid, integer) to anon;
