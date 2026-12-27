create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, verification_status)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1), 'Student'), 60),
    case when new.email_confirmed_at is not null then 'verified' else 'unverified' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function public.handle_user_confirmed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles set verification_status = 'verified' where id = new.id and verification_status = 'unverified';
  end if;
  return new;
end $$;
revoke execute on function public.handle_user_confirmed() from public, anon, authenticated;

create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_confirmed();

update public.profiles p set verification_status = 'verified'
from auth.users u
where u.id = p.id and u.email_confirmed_at is not null and p.verification_status = 'unverified';

alter table public.vehicles alter column review_status set default 'approved';
update public.vehicles set review_status = 'approved' where review_status = 'pending';

drop policy "Owner adds vehicle" on public.vehicles;
create policy "Verified owner adds vehicle" on public.vehicles for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and review_status = 'approved'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.verification_status = 'verified' and p.account_status = 'active')
  );

comment on table public.verification_submissions is 'DEPRECATED: students are verified when their email is confirmed; no moderator review.';