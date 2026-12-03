-- Track the signed-in worker who most recently created or changed each material row.
-- Existing records remain untouched; NULL means unknown attribution.
ALTER TABLE public.room_material ADD COLUMN IF NOT EXISTS entered_by_worker_id text;
ALTER TABLE public.room_material ADD COLUMN IF NOT EXISTS entered_by_worker_name text;
ALTER TABLE public.baustelle_material ADD COLUMN IF NOT EXISTS entered_by_worker_id text;
ALTER TABLE public.baustelle_material ADD COLUMN IF NOT EXISTS entered_by_worker_name text;
