alter table public.invoice_review_requests
 add column if not exists processing_started_at timestamptz,
 add column if not exists processing_error text,
 add column if not exists ai_usage jsonb;
