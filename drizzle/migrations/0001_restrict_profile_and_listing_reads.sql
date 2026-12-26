create or replace function public.is_verified_student() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.verification_status = 'verified'
      and p.account_status = 'active'
  )
$$;
revoke execute on function public.is_verified_student() from public, anon;
grant execute on function public.is_verified_student() to authenticated, service_role;

create or replace function public.my_request_listing_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select listing_id from public.listing_members where user_id = auth.uid()
$$;
revoke execute on function public.my_request_listing_ids() from public, anon;
grant execute on function public.my_request_listing_ids() to authenticated, service_role;

drop policy "Students read profiles" on public.profiles;
create policy "Self, verified students or admins read profiles" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.is_verified_student())
    or (select public.has_role((select auth.uid()), 'admin'))
  );

drop policy "Students read listings" on public.listings;
create policy "Involved, verified students or admins read listings" on public.listings
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or id in (select public.my_request_listing_ids())
    or (status in ('open', 'forming') and (select public.is_verified_student()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );