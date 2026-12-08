-- The Overview's relationship summary: free text on the client, edited by people who may edit the client.
alter table public.clients
  add column relationship_summary text check (relationship_summary is null or length(relationship_summary) <= 2000),
  add column strategic_notes text check (strategic_notes is null or length(strategic_notes) <= 4000),
  add column key_priorities text check (key_priorities is null or length(key_priorities) <= 2000);
