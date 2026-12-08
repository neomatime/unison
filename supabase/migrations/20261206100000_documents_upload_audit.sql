-- Uploads and scans are written by the server with the service role, which has no signed-in user, so the generic audit trigger
-- would record them with no actor. The server now writes those events itself with the real actor (upload, scan, upload_refused),
-- and the trigger skips the service role's own writes so each upload is recorded once. A signed-in member's edits (rename,
-- describe, move, archive) are still recorded by the trigger with their actor, as before.
drop trigger if exists documents_audit on public.documents;
create trigger documents_audit after insert or update or delete on public.documents
  for each row when (current_user <> 'service_role') execute function public.record_audit_event();
