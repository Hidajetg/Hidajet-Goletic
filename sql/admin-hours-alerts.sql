
create schema if not exists solstone_internal;
revoke all on schema solstone_internal from public, anon, authenticated;

create table if not exists public.admin_hours_alerts (
  id bigint generated always as identity primary key,
  admin_id bigint not null,
  worker_id bigint not null,
  worker_name text not null,
  work_date date not null,
  kind text not null check (kind in ('missing','overtime')),
  hours numeric,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table public.admin_hours_alerts enable row level security;
revoke all on public.admin_hours_alerts from public, anon, authenticated;
grant select, delete on public.admin_hours_alerts to service_role;
create index if not exists admin_hours_alerts_admin_expiry on public.admin_hours_alerts (admin_id, expires_at);

create table if not exists solstone_internal.hours_alert_sent (
  admin_id bigint not null,
  worker_id bigint not null,
  work_date date not null,
  kind text not null,
  primary key (admin_id, worker_id, work_date, kind)
);

create or replace function solstone_internal.refresh_hours_alerts(p_now timestamptz default now())
returns void language plpgsql security invoker set search_path = '' as $$
declare
  local_now timestamp := p_now at time zone 'Europe/Vienna';
  local_day date := local_now::date;
  prior_day date := local_day - 1;
  expiry timestamptz := (local_day + time '18:00') at time zone 'Europe/Vienna';
begin
  delete from public.admin_hours_alerts where expires_at <= p_now;
  delete from solstone_internal.hours_alert_sent where work_date < local_day - 14;
  if local_now::time < time '08:00' or local_now::time >= time '18:00' then return; end if;
  if extract(isodow from local_day) > 5 then return; end if;
  while extract(isodow from prior_day) > 5 loop prior_day := prior_day - 1; end loop;

  with staff as (
    select id,name from public.workers where active is true and lower(role)='worker'
  ), admins as (
    select id from public.workers where active is true and lower(role)='admin'
  ), daily as (
    select w.id as worker_id, w.name as worker_name, h.datum as work_date,
      count(*) as entry_count,
      coalesce(sum(coalesce(h.ukupno_sati,h.sati,0)) filter (where coalesce(h.tip_unosa,'RAD')='RAD'),0) as net_hours
    from staff w join public.baustelle_hours h
      on (h.worker_id=w.id or (h.worker_id is null and lower(trim(h.radnik))=lower(trim(w.name))))
    where h.datum in (prior_day,local_day)
    group by w.id,w.name,h.datum
  ), candidates as (
    select w.id as worker_id,w.name as worker_name,prior_day as work_date,'missing'::text as kind,null::numeric as hours
    from staff w where local_now::time < time '09:00'
      and not exists(select 1 from daily d where d.worker_id=w.id and d.work_date=prior_day)
    union all
    select worker_id,worker_name,work_date,'overtime',net_hours from daily where net_hours>8.5
  ), claimed as (
    insert into solstone_internal.hours_alert_sent(admin_id,worker_id,work_date,kind)
    select a.id,c.worker_id,c.work_date,c.kind from admins a cross join candidates c
    on conflict do nothing returning admin_id,worker_id,work_date,kind
  )
  insert into public.admin_hours_alerts(admin_id,worker_id,worker_name,work_date,kind,hours,created_at,expires_at)
  select l.admin_id,l.worker_id,c.worker_name,l.work_date,l.kind,c.hours,p_now,expiry
  from claimed l join candidates c using(worker_id,work_date,kind);
end;
$$;
revoke all on function solstone_internal.refresh_hours_alerts(timestamptz) from public, anon, authenticated;
select cron.schedule('solstone-admin-hours-alerts-vienna', '*/5 * * * *', $job$select solstone_internal.refresh_hours_alerts();$job$);
