-- REVIEW ONLY. Not applied to production.
-- Create only after security review and a controlled migration.
-- Access exclusively through authenticated server API using verified admin identity.
create table if not exists public.poslovodja_site_billing (
  baustelle_id bigint primary key references public.baustellen(id) on delete cascade,
  mode text not null check (mode in ('m2','position')),
  updated_by_worker_id text not null,
  updated_at timestamptz not null default now()
);
alter table public.poslovodja_site_billing enable row level security;
revoke all on public.poslovodja_site_billing from anon, authenticated;
-- No direct browser access. Backend service role performs authorized reads/writes.
