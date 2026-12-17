-- The platform's default grants gave signed-in users more than the 3 policies allow (delete, truncate). Agreements are archived, never deleted.
revoke delete, truncate, references, trigger on public.agreements from authenticated, anon;
