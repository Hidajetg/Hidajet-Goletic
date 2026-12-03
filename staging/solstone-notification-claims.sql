-- Additive, service-role-only deduplication for Arbeitsinfo push events.
create table if not exists public.solstone_notification_claims (
 event_key text primary key,
 site_id bigint not null,
 claimed_at timestamptz not null default now()
);
alter table public.solstone_notification_claims enable row level security;
revoke all on public.solstone_notification_claims from anon, authenticated;
grant select,insert,update,delete on public.solstone_notification_claims to service_role;
