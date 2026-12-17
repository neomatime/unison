-- Read-only agreement status feed for HIVE, so HIVE can end its own agreement when UNISON's is terminated, and see whether its mandatory documents are approved.
-- Same key as the client feed (client_api_keys): one key per organisation, stored as a hash, revocable. Nothing commercial is
-- exposed: no prices, services or contacts, only the reference, the status and the dates.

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
