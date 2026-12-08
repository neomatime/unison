-- HIMARK-ENG-001 hardening (SEC-002, SEC-011, DB-012). No behaviour change for signed-in users.

-- 1. set_updated_at only calls now(), which lives in pg_catalog, so an empty search path is safe.
alter function public.set_updated_at() set search_path = '';

-- 2. Trigger functions run whoever caused the write; nobody needs to call them over /rest/v1/rpc.
revoke execute on function public.project_dependencies_reject_cycle() from public, anon, authenticated;
revoke execute on function public.record_delivery_item_phase() from public, anon, authenticated;
revoke execute on function public.record_framework_version() from public, anon, authenticated;

-- 3. Evaluate auth.uid() once per statement instead of once per row (same rule, same result).
alter policy user_rights_select on public.user_rights
  using ((user_id = (select auth.uid())) or has_role(organization_id, array['owner'::text, 'admin'::text]));

alter policy rights_audit_insert on public.rights_audit
  with check (has_role(organization_id, array['owner'::text, 'admin'::text]) and actor_id = (select auth.uid()));
