
create table if not exists public.invoice_review_requests (
 id uuid primary key default gen_random_uuid(),
 baustelle_id bigint not null unique,
 created_by bigint not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 status text not null default 'draft' check (status in ('draft','pending','completed','approved')),
 offer_path text, offer_name text, invoice_path text, invoice_name text,
 report jsonb, result jsonb,
 requested_at timestamptz, approved_at timestamptz, approved_by bigint,
 check (status='draft' or (offer_path is not null and report is not null)),
 check (status not in ('completed','approved') or (result is not null and jsonb_typeof(result)='object' and jsonb_typeof(result->'items')='array')),
 check (status<>'approved' or (invoice_path is not null and approved_at is not null and approved_by is not null))
);
alter table public.invoice_review_requests enable row level security;
revoke all on public.invoice_review_requests from public, anon, authenticated;
grant select,insert,update on public.invoice_review_requests to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('invoice-review-private','invoice-review-private',false,20971520,array['application/pdf'])
on conflict (id) do nothing;

create or replace function public.invoice_review_report(p_site bigint)
returns jsonb language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object(
 'site',jsonb_build_object('id',b.id,'name',b.naziv,'location',b.lokacija,'description',b.opis),
 'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',coalesce(nullif(r.naziv,''),r.name),'floor',r.etage) order by r.id) from public.prostorije r where r.baustelle_id=b.id),'[]'::jsonb),
 'productivity',coalesce((select jsonb_agg(to_jsonb(p) order by p.datum,p.id) from public.produktivnost p where p.baustelle_id=b.id),'[]'::jsonb),
 'hours',coalesce((select jsonb_agg(to_jsonb(h) order by h.datum,h.id) from public.baustelle_hours h where h.baustelle_id=b.id and coalesce(h.tip_unosa,'RAD')='RAD'),'[]'::jsonb),
 'room_material',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('material_name',coalesce(nullif(m.custom_naziv,''),nullif(c.naziv_de,''),c.naziv),'unit',coalesce(nullif(m.custom_jedinica,''),c.jedinica)) order by m.id) from public.room_material m join public.prostorije r on r.id=m.room_id left join public.materials c on c.id=m.material_id where r.baustelle_id=b.id),'[]'::jsonb),
 'site_material',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('material_name',coalesce(nullif(m.custom_naziv,''),nullif(m.materijal,''),nullif(c.naziv_de,''),c.naziv),'unit',coalesce(nullif(m.custom_jedinica,''),m.jedinica,c.jedinica)) order by m.id) from public.baustelle_material m left join public.materials c on c.id=m.material_id where m.baustelle_id=b.id),'[]'::jsonb),
 'regie',coalesce((select jsonb_agg((to_jsonb(g)-'unterschrift_auftragnehmer'-'unterschrift_auftraggeber')||jsonb_build_object(
 'workers',coalesce((select jsonb_agg(to_jsonb(w) order by w.id) from public.regiebericht_workers w where w.regiebericht_id=g.id),'[]'::jsonb),
 'rooms',coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from public.regiebericht_rooms r where r.regiebericht_id=g.id),'[]'::jsonb),
 'materials',coalesce((select jsonb_agg(to_jsonb(m) order by m.id) from public.regiebericht_materials m where m.regiebericht_id=g.id),'[]'::jsonb)) order by g.datum,g.id) from public.regieberichte g where g.baustelle_id=b.id),'[]'::jsonb),
 'notes',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'room_id',n.room_id,'text',n.tekst,'created_at',n.created_at) order by n.id) from public.room_notes n where n.baustelle_id=b.id),'[]'::jsonb)
 ) from public.baustellen b where b.id=p_site and b.status='Archiv';
$$;
revoke all on function public.invoice_review_report(bigint) from public,anon,authenticated;
grant execute on function public.invoice_review_report(bigint) to service_role;
