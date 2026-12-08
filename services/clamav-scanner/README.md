# UNISON ClamAV scanner

A small service that scans uploaded client files with ClamAV. UNISON gives it a short-lived signed link; it fetches the file,
scans it, and answers `clean`, `infected` or `error`. It holds no storage credentials.

## Deploy
Any host that runs a container with about 3 GB of memory (ClamAV loads its signature database into memory, and 2 GB was killed for running out) works: Fly.io,
Railway, Render, or a small VPS.

1. Build and run `services/clamav-scanner/Dockerfile`.
2. Set these environment variables on the service:
   - `SCAN_TOKEN`: a long random secret. Generate one, and keep it out of the repository.
   - `ALLOWED_HOST`: the storage host only, for example `nwdzpjzllhhqwawmsxjd.supabase.co`. Links to any other host are refused.
3. Expose port 8080 over https. Check `GET /health` answers `{"ok":true}` (it needs no token).

## Connect UNISON
Set these in the Vercel project's environment variables, then redeploy:
- `CLAMAV_SCAN_URL`: the service address plus `/scan`, for example `https://scanner.example.com/scan`.
- `CLAMAV_SCAN_TOKEN`: the same value as `SCAN_TOKEN`.

Until both are set, UNISON stores new files as "Not scanned" and they open as before. Once they are set, every new client
file is scanned: files wait as "Scan pending", infected files are deleted from storage, and a failed scan keeps the file
blocked until it is rescanned.

## Limits
ClamAV catches known malware. It does not catch new or targeted malware, so it complements, and does not replace, the type and content checks.
