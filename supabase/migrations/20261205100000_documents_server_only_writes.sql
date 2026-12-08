-- File records are created and scanned only by the server, after it has checked the path, type, size and content (and scanned the
-- file). The browser can no longer insert a documents row, nor change the fields those checks establish. Reads, and edits to a
-- file's name, description, category, collection and archive state, are unchanged.
drop policy if exists documents_insert on public.documents;
revoke insert on public.documents from authenticated, anon;

create or replace function public.documents_guard_server_fields() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') and (
    new.organization_id is distinct from old.organization_id
    or new.storage_path is distinct from old.storage_path
    or new.mime_type is distinct from old.mime_type
    or new.file_size is distinct from old.file_size
    or new.uploaded_by is distinct from old.uploaded_by
    or new.scan_status is distinct from old.scan_status
    or new.scan_detail is distinct from old.scan_detail
    or new.scanned_at is distinct from old.scanned_at
  ) then
    raise exception 'These file fields are set by the server.' using errcode = '42501';
  end if;
  return new;
end $$;

revoke all on function public.documents_guard_server_fields() from public, anon, authenticated;

drop trigger if exists documents_guard_server_fields on public.documents;
create trigger documents_guard_server_fields before update on public.documents
  for each row execute function public.documents_guard_server_fields();
