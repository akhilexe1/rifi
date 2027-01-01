-- 1. Roles: suspended accounts hold no role, and only your own role can be checked.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select (auth.uid() is null or _user_id = auth.uid())
    and exists (
      select 1 from public.user_roles r
      join public.profiles p on p.id = r.user_id
      where r.user_id = _user_id and r.role = _role and p.account_status = 'active'
    )
$$;

-- 2. Account status is private to its owner.
create or replace function public.my_account_status() returns text
language sql stable security definer set search_path = public as $$
  select account_status from public.profiles where id = auth.uid()
$$;
revoke execute on function public.my_account_status() from public, anon;
grant execute on function public.my_account_status() to authenticated, service_role;

drop policy "Verified students post listings" on public.listings;
create policy "Verified students post listings" on public.listings for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'open' and seats_taken = 0 and (select public.is_verified_student()));

drop policy "Verified students request to join" on public.listing_members;
create policy "Verified students request to join" on public.listing_members for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_verified_student()));

drop policy "Verified owner adds vehicle" on public.vehicles;
create policy "Verified owner adds vehicle" on public.vehicles for insert to authenticated
  with check (owner_id = (select auth.uid()) and review_status = 'approved' and (select public.is_verified_student()));

drop policy "Users create own profile" on public.profiles;
create policy "Users create own profile" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create or replace function public.guard_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.account_status := 'active';
      new.verification_status := case
        when exists (select 1 from auth.users u where u.id = new.id and u.email_confirmed_at is not null) then 'verified'
        else 'unverified' end;
    end if;
    return new;
  end if;
  new.updated_at := now();
  new.created_at := old.created_at;
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    if old.account_status <> 'active' then
      raise exception 'This account is suspended' using errcode = '42501';
    end if;
    if new.verification_status is distinct from old.verification_status
       or new.account_status is distinct from old.account_status
       or new.id <> old.id then
      raise exception 'Verification and account status cannot be changed here' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger guard_profile on public.profiles;
create trigger guard_profile before insert or update on public.profiles for each row execute function public.guard_profile();

revoke select on public.profiles from authenticated;
grant select (id, display_name, campus_id, department, year_of_study, avatar_tone, verification_status, created_at, updated_at)
  on public.profiles to authenticated;

-- 3. Join-request notes stay between the requester and the organiser.
create or replace function public.journey_members(_listing_id uuid)
returns table (id uuid, user_id uuid, passenger_count integer, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.user_id, m.passenger_count, m.status, m.created_at
  from public.listing_members m
  where m.listing_id = _listing_id and m.status = 'accepted'
    and _listing_id in (select public.my_listing_ids())
  order by m.created_at, m.id
$$;
revoke execute on function public.journey_members(uuid) from public, anon;
grant execute on function public.journey_members(uuid) to authenticated, service_role;

drop policy "Members visible to those involved" on public.listing_members;
create policy "Members visible to those involved" on public.listing_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or listing_id in (select id from public.listings where owner_id = (select auth.uid()))
  );

-- 4. Journeys: own vehicles only, and closed journeys stay closed.
create or replace function public.guard_listing() returns trigger language plpgsql security definer set search_path = public as $$
declare v_cap integer; v_owner uuid;
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    if new.kind = 'ride' then
      select passenger_capacity, owner_id into v_cap, v_owner from public.vehicles where id = new.vehicle_id;
      if v_cap is null or v_owner <> new.owner_id then
        raise exception 'A private ride needs one of your own vehicles' using errcode = '42501';
      end if;
      if new.seats_total > v_cap then
        raise exception 'Seats offered cannot exceed the vehicle''s legal passenger capacity' using errcode = '42501';
      end if;
    end if;
    return new;
  end if;
  new.updated_at := now();
  new.created_at := old.created_at;
  if new.owner_id <> old.owner_id or new.kind <> old.kind then
    raise exception 'Listing owner and type cannot change' using errcode = '42501';
  end if;
  if new.seats_taken <> old.seats_taken and pg_trigger_depth() < 2 then
    raise exception 'Seats taken is managed by Rifi' using errcode = '42501';
  end if;
  if new.vehicle_id is not null
     and (new.vehicle_id is distinct from old.vehicle_id or new.seats_total <> old.seats_total) then
    select passenger_capacity, owner_id into v_cap, v_owner from public.vehicles where id = new.vehicle_id;
    if new.kind <> 'ride' or v_cap is null or v_owner <> new.owner_id then
      raise exception 'A journey can only use one of your own vehicles' using errcode = '42501';
    end if;
    if new.seats_total > v_cap then
      raise exception 'Seats offered cannot exceed the vehicle''s legal passenger capacity' using errcode = '42501';
    end if;
  end if;
  if new.status is distinct from old.status then
    if old.status in ('cancelled', 'completed') then
      raise exception 'This journey is already closed' using errcode = '42501';
    end if;
    if old.status = 'arranged' and new.status not in ('completed', 'cancelled') then
      raise exception 'An arranged journey can only be completed or cancelled' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- 5. Timestamps are set by the system.
create or replace function public.pin_created_at() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
  else
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
revoke execute on function public.pin_created_at() from public, anon, authenticated;

create trigger pin_created_at before insert or update on public.verification_submissions for each row execute function public.pin_created_at();
create trigger pin_created_at before insert or update on public.vehicles for each row execute function public.pin_created_at();
create trigger pin_created_at before insert or update on public.messages for each row execute function public.pin_created_at();
create trigger pin_created_at before insert or update on public.listing_members for each row execute function public.pin_created_at();

-- 6. Decisions are made once.
create or replace function public.guard_review() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'verification_submissions' then
    if old.status <> 'pending' then
      raise exception 'This verification was already reviewed' using errcode = '42501';
    end if;
  elsif tg_table_name = 'reports' then
    if old.status <> 'open' then
      raise exception 'This report was already closed' using errcode = '42501';
    end if;
    new.created_at := old.created_at;
  elsif tg_table_name = 'vehicles' then
    if new.review_status is distinct from old.review_status and old.review_status <> 'pending' then
      raise exception 'This vehicle was already reviewed' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.guard_review() from public, anon, authenticated;

create trigger guard_review before update on public.verification_submissions for each row execute function public.guard_review();
create trigger guard_review before update on public.reports for each row execute function public.guard_review();
create trigger guard_review before update on public.vehicles for each row execute function public.guard_review();

-- 7. No reports naming yourself.
alter table public.reports add constraint reports_not_self
  check (reported_user_id is null or reported_user_id <> reporter_id) not valid;