create table if not exists public.worker_device_bindings (
 worker_id bigint primary key references public.workers(id) on delete cascade,
 binding_id uuid not null unique default gen_random_uuid(),
 device_hash text not null check (device_hash ~ '^[0-9a-f]{64}$'),
 device_label text not null check (char_length(device_label)<=100),
 registered_at timestamptz not null default now()
);
alter table public.worker_device_bindings enable row level security;
revoke all on public.worker_device_bindings from public, anon, authenticated;
grant select,insert,delete on public.worker_device_bindings to service_role;
