alter table public.baustellen add column if not exists archived_at timestamptz;
create or replace function public.track_baustelle_archive_date()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if TG_OP = 'INSERT' then
    if NEW.status = 'Archiv' then NEW.archived_at := coalesce(NEW.archived_at,clock_timestamp()); end if;
  elsif NEW.status is distinct from OLD.status then
    if NEW.status = 'Archiv' then NEW.archived_at := clock_timestamp();
    else NEW.archived_at := null;
    end if;
  end if;
  return NEW;
end;
$$;
revoke all on function public.track_baustelle_archive_date() from public,anon,authenticated;
create trigger solstone_track_archive_date before insert or update of status on public.baustellen
for each row execute function public.track_baustelle_archive_date();

create or replace function public.invoice_review_open_sites()
returns table(id bigint,naziv text,lokacija text,review_date date,date_source text)
language sql stable security invoker set search_path = '' as $$
with activity as (
 select baustelle_id,datum::date as day from public.baustelle_hours where coalesce(tip_unosa,'RAD')='RAD'
 union all select baustelle_id,datum::date from public.produktivnost
 union all select baustelle_id,datum::date from public.regieberichte
), work as (
 select baustelle_id,max(day) last_day from activity group by baustelle_id
), archive_index as (
 select original_baustelle_id,max(archived_at) archived_at from public.baustelle_archive_index group by original_baustelle_id
), eligible as (
 select b.id,b.naziv,b.lokacija,w.last_day,
 coalesce(b.archived_at,greatest(b.archived_file_at,a.archived_at)) archive_date
 from public.baustellen b
 left join work w on w.baustelle_id=b.id
 left join archive_index a on a.original_baustelle_id=b.id
 where b.status='Archiv'
 and not exists(select 1 from public.invoice_review_requests r where r.baustelle_id=b.id and r.status='approved')
)
select e.id,e.naziv,e.lokacija,coalesce((e.archive_date at time zone 'Europe/Vienna')::date,e.last_day),
 case when e.archive_date is not null then 'archive' else 'last_work' end
from eligible e
where coalesce(e.last_day,(e.archive_date at time zone 'Europe/Vienna')::date) >= date '2026-11-01'
order by coalesce((e.archive_date at time zone 'Europe/Vienna')::date,e.last_day) desc,e.archive_date desc nulls last,e.id desc;
$$;
revoke all on function public.invoice_review_open_sites() from public,anon,authenticated;
grant execute on function public.invoice_review_open_sites() to service_role;
