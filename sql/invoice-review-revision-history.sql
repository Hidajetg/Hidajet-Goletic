alter table public.invoice_review_requests
 add column if not exists invoice_revisions jsonb not null default '[]'::jsonb;
