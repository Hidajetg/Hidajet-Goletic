begin;
alter table public.vehicle_fuel_entries add column if not exists odometer_km integer check (odometer_km between 0 and 3000000);
alter table public.vehicle_fuel_entries add column if not exists full_tank boolean;
create table if not exists public.vehicle_site_distances (
 site_id bigint primary key, roundtrip_km numeric(12,2) not null check(roundtrip_km>=0 and roundtrip_km<=2000),
 updated_by bigint not null, updated_at timestamptz not null default now()
);
create table if not exists public.vehicle_month_allocations (
 car_id bigint not null, month date not null check(extract(day from month)=1), total_km numeric(12,2) not null check(total_km>0 and total_km<=100000),
 site_km jsonb not null check(jsonb_typeof(site_km)='object'),
 updated_by bigint not null, updated_at timestamptz not null default now(), primary key(car_id,month)
);
alter table public.vehicle_site_distances enable row level security;
alter table public.vehicle_month_allocations enable row level security;
revoke all on public.vehicle_site_distances,public.vehicle_month_allocations from public,anon,authenticated;
grant select,insert,update,delete on public.vehicle_site_distances,public.vehicle_month_allocations to service_role;
-- Site creation now uses verified administrator server endpoint.
revoke insert on public.baustellen from public,anon,authenticated;
commit;