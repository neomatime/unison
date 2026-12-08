-- Malware scanning of uploaded files. Existing rows stay 'unscanned' and keep working.
alter table public.documents
  add column scan_status text not null default 'unscanned' check (scan_status in ('unscanned', 'pending', 'clean', 'infected', 'error')),
  add column scan_detail text,
  add column scanned_at timestamptz;
comment on column public.documents.scan_status is 'unscanned: no scanner was configured (or the file predates scanning). pending: waiting for a scan. clean: scanned, nothing found. infected: removed from storage. error: the scan failed, so the file stays blocked until it is rescanned.';
