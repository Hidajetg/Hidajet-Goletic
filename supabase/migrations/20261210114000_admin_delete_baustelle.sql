-- Only the verified application server can invoke this operation.
-- Keep the existing RESTRICT FK: deleting a site never implicitly deletes chat
-- from other callers. The explicit operation is atomic and site-scoped.
create or replace function public.admin_delete_baustelle(p_site_id bigint)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.baustellen where id = p_site_id for update;
  if not found then return false; end if;
  delete from public.solstone_chat_rooms
    where kind = 'site' and site_id = p_site_id;
  delete from public.baustellen where id = p_site_id;
  return found;
end;
$$;
revoke all on function public.admin_delete_baustelle(bigint) from public, anon, authenticated;
grant execute on function public.admin_delete_baustelle(bigint) to service_role;
-- The browser uses a publishable key and cannot establish an admin role in SQL.
-- All future site deletions must go through the verified server endpoint.
revoke delete on public.baustellen from public, anon, authenticated;
