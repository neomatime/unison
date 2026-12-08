-- The audit log only accepted insert, update and delete, so the upload, scan and upload_refused events the server writes for files
-- (20261206100000_documents_upload_audit.sql) were rejected. Allow them.
alter table public.audit_events drop constraint audit_events_action_check;
alter table public.audit_events add constraint audit_events_action_check
  check (action = any (array['insert', 'update', 'delete', 'upload', 'scan', 'upload_refused']));
