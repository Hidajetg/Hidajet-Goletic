-- REVIEW ONLY: not executed against the live database.
-- A separate evidence ledger; existing productivity and material records stay unchanged.
create table if not exists public.poslovodja_work_material_evidence (
  id bigint generated always as identity primary key,
  baustelle_id bigint not null references public.baustellen(id),
  room_id bigint not null references public.prostorije(id),
  work_description text not null check (char_length(btrim(work_description)) between 4 and 1000),
  work_key text not null check (char_length(btrim(work_key)) between 4 and 1000),
  material_id bigint not null references public.materials(id),
  worker_id text not null,
  confirmed_at timestamptz not null default now(),
  confirmation_id uuid not null,
  unique (confirmation_id, material_id)
);
create index if not exists poslovodja_material_work_key_idx
  on public.poslovodja_work_material_evidence(work_key, material_id);
alter table public.poslovodja_work_material_evidence enable row level security;
revoke all on public.poslovodja_work_material_evidence from anon, authenticated;
-- No direct worker access; verified server-side session and confirmed workflow required.
-- Validate worker/site/room association and original confirmation before server insert.
-- This ledger stores links only: never invents or infers consumption quantities.
