-- Apply only when the economy-draft release is approved.
begin;
create table if not exists public.vehicle_fuel_config (
 car_id bigint primary key references public.cars(id) on delete cascade,
 fuels text[] not null check (cardinality(fuels) between 1 and 4 and fuels <@ array['petrol','diesel','lpg','cng','electric']::text[]),
 updated_by bigint not null,
 updated_at timestamptz not null default now()
);
create table if not exists public.vehicle_fuel_entries (
 id uuid primary key,
 car_id bigint not null,
 car_name text not null,
 plate text,
 worker_id bigint not null,
 worker_name text not null,
 fuel text not null check(fuel in ('petrol','diesel','lpg','cng','electric')),
 quantity numeric(12,3) not null check(quantity>0 and quantity<=1000),
 unit text not null check((fuel='electric' and unit='kWh') or (fuel='cng' and unit='kg') or (fuel in ('petrol','diesel','lpg') and unit='l')),
 amount numeric(12,2) not null check(amount>=0 and amount<=10000),
 created_at timestamptz not null default now()
);
alter table public.vehicle_fuel_config enable row level security;
alter table public.vehicle_fuel_entries enable row level security;
revoke all on public.vehicle_fuel_config,public.vehicle_fuel_entries from public,anon,authenticated;
grant select,insert,update,delete on public.vehicle_fuel_config to service_role;
grant select,insert,delete on public.vehicle_fuel_entries to service_role;
create index if not exists vehicle_fuel_entries_date on public.vehicle_fuel_entries(created_at,car_id);
-- The user explicitly identified the Fiat 500 as electric. Do not infer the other vehicles.
insert into public.vehicle_fuel_config(car_id,fuels,updated_by)
select id,array['electric'],0 from public.cars where regexp_replace(lower(coalesce(plate,'')),'[^a-z0-9]','','g')='il140pd'
on conflict(car_id) do nothing;
commit;
