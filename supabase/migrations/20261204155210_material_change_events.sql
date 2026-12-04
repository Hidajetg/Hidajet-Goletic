CREATE SCHEMA IF NOT EXISTS solstone_private;
REVOKE ALL ON SCHEMA solstone_private FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS public.material_change_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 source_table text NOT NULL,
 source_id bigint NOT NULL,
 baustelle_id bigint,
 room_id bigint,
 room_name text,
 material_name text NOT NULL,
 unit text,
 delta numeric NOT NULL,
 total numeric NOT NULL,
 kind text NOT NULL CHECK (kind IN ('insert','increase','decrease','delete','snapshot')),
 worker_id text,
 worker_name text,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.material_change_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.material_change_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.material_change_events TO service_role;
CREATE INDEX IF NOT EXISTS material_change_events_created_idx ON public.material_change_events(created_at DESC);
CREATE OR REPLACE FUNCTION solstone_private.record_material_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
 v jsonb; change_qty numeric; total_qty numeric; event_kind text;
 site_id bigint; rid bigint; rname text; mname text; munit text; mid bigint;
BEGIN
 IF TG_OP = 'UPDATE' THEN
   change_qty := coalesce(NEW.kolicina,0) - coalesce(OLD.kolicina,0);
   IF change_qty = 0 THEN RETURN NEW; END IF;
   total_qty := coalesce(NEW.kolicina,0);
   event_kind := CASE WHEN change_qty > 0 THEN 'increase' ELSE 'decrease' END;
   v := to_jsonb(NEW);
 ELSIF TG_OP = 'INSERT' THEN
   total_qty := coalesce(NEW.kolicina,0); change_qty := total_qty;
   IF change_qty = 0 THEN RETURN NEW; END IF;
   event_kind := 'insert'; v := to_jsonb(NEW);
 ELSE
   change_qty := -coalesce(OLD.kolicina,0); total_qty := 0;
   IF change_qty = 0 THEN RETURN OLD; END IF;
   event_kind := 'delete'; v := to_jsonb(OLD);
 END IF;
 rid := (v->>'room_id')::bigint; site_id := (v->>'baustelle_id')::bigint;
 IF rid IS NOT NULL THEN
   SELECT p.baustelle_id, coalesce(nullif(p.naziv,''),p.name) INTO site_id,rname FROM public.prostorije p WHERE p.id=rid;
 END IF;
 mid := (v->>'material_id')::bigint;
 SELECT coalesce(nullif(m.naziv_de,''),m.naziv),m.jedinica INTO mname,munit FROM public.materials m WHERE m.id=mid;
 INSERT INTO public.material_change_events(source_table,source_id,baustelle_id,room_id,room_name,material_name,unit,delta,total,kind,worker_id,worker_name)
 VALUES (TG_TABLE_NAME,(v->>'id')::bigint,site_id,rid,rname,coalesce(nullif(v->>'custom_naziv',''),nullif(v->>'materijal',''),mname,'Material'),coalesce(nullif(v->>'custom_jedinica',''),nullif(v->>'jedinica',''),munit),change_qty,total_qty,event_kind,
 CASE WHEN TG_OP <> 'DELETE' THEN v->>'entered_by_worker_id' END,
 CASE WHEN TG_OP <> 'DELETE' THEN v->>'entered_by_worker_name' END);
 IF TG_OP = 'DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION solstone_private.record_material_change() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS solstone_material_change ON public.room_material;
CREATE TRIGGER solstone_material_change AFTER INSERT OR UPDATE OF kolicina OR DELETE ON public.room_material FOR EACH ROW EXECUTE FUNCTION solstone_private.record_material_change();
DROP TRIGGER IF EXISTS solstone_material_change ON public.baustelle_material;
CREATE TRIGGER solstone_material_change AFTER INSERT OR UPDATE OF kolicina OR DELETE ON public.baustelle_material FOR EACH ROW EXECUTE FUNCTION solstone_private.record_material_change();
-- Pre-existing rows created today: show current quantity as a snapshot, not an invented change history.
INSERT INTO public.material_change_events(source_table,source_id,baustelle_id,room_id,room_name,material_name,unit,delta,total,kind,created_at)
SELECT 'room_material',r.id,p.baustelle_id,r.room_id,coalesce(nullif(p.naziv,''),p.name),coalesce(nullif(r.custom_naziv,''),nullif(m.naziv_de,''),m.naziv,'Material'),coalesce(nullif(r.custom_jedinica,''),m.jedinica),0,coalesce(r.kolicina,0),'snapshot',r.created_at
FROM public.room_material r LEFT JOIN public.prostorije p ON p.id=r.room_id LEFT JOIN public.materials m ON m.id=r.material_id
WHERE (r.created_at AT TIME ZONE 'Europe/Vienna')::date=(now() AT TIME ZONE 'Europe/Vienna')::date AND NOT EXISTS (SELECT 1 FROM public.material_change_events e WHERE e.source_table='room_material' AND e.source_id=r.id);
INSERT INTO public.material_change_events(source_table,source_id,baustelle_id,material_name,unit,delta,total,kind,created_at)
SELECT 'baustelle_material',r.id,r.baustelle_id,coalesce(nullif(r.custom_naziv,''),nullif(r.materijal,''),nullif(m.naziv_de,''),m.naziv,'Material'),coalesce(nullif(r.custom_jedinica,''),nullif(r.jedinica,''),m.jedinica),0,coalesce(r.kolicina,0),'snapshot',r.created_at
FROM public.baustelle_material r LEFT JOIN public.materials m ON m.id=r.material_id
WHERE (r.created_at AT TIME ZONE 'Europe/Vienna')::date=(now() AT TIME ZONE 'Europe/Vienna')::date AND NOT EXISTS (SELECT 1 FROM public.material_change_events e WHERE e.source_table='baustelle_material' AND e.source_id=r.id);
