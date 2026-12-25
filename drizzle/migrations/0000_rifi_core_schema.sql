create type public.app_role as enum ('admin', 'moderator', 'user');

-- campuses
create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  created_at timestamptz not null default now()
);
grant select on public.campuses to authenticated;
grant all on public.campuses to service_role;
alter table public.campuses enable row level security;
create policy "Students read campuses" on public.campuses for select to authenticated using (true);
insert into public.campuses (id, name, location) values
  ('00000000-0000-4000-8000-000000000001', 'CMR College', 'Kandlakoya, Medchal Road, Telangana');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Student' check (char_length(display_name) between 1 and 60),
  campus_id uuid references public.campuses(id) default '00000000-0000-4000-8000-000000000001',
  department text check (department is null or char_length(department) <= 80),
  year_of_study integer check (year_of_study is null or year_of_study between 1 and 6),
  avatar_tone text not null default 'burgundy' check (avatar_tone in ('burgundy','rose','sand','clay','plum','olive')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','verified','rejected')),
  account_status text not null default 'active' check (account_status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_campus_id_idx on public.profiles (campus_id);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create policy "Students read profiles" on public.profiles for select to authenticated using (true);
create policy "Users create own profile" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and verification_status = 'unverified' and account_status = 'active');
create policy "Users or admins update profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.guard_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    if new.verification_status is distinct from old.verification_status
       or new.account_status is distinct from old.account_status
       or new.id <> old.id then
      raise exception 'Only a moderator can change verification or account status' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1), 'Student'), 60))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  listing_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
grant select, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Users read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Users update own notifications" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- verification
create table public.verification_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  roll_number text not null check (char_length(roll_number) between 4 and 30),
  college_email text check (college_email is null or char_length(college_email) <= 120),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewer_id uuid,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);
create index verification_user_created_idx on public.verification_submissions (user_id, created_at desc);
create unique index verification_one_pending_idx on public.verification_submissions (user_id) where status = 'pending';
create index verification_status_idx on public.verification_submissions (status, created_at);
grant select, insert, update on public.verification_submissions to authenticated;
grant all on public.verification_submissions to service_role;
alter table public.verification_submissions enable row level security;
create policy "Owner or admin reads verification" on public.verification_submissions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner submits verification" on public.verification_submissions for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and reviewer_id is null and reviewed_at is null);
create policy "Admin reviews verification" on public.verification_submissions for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.apply_verification_review() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved','rejected') then
    update public.profiles set verification_status = case when new.status = 'approved' then 'verified' else 'rejected' end where id = new.user_id;
    insert into public.notifications (user_id, kind, title, body)
    values (new.user_id, 'verification',
      case when new.status = 'approved' then 'Student status verified' else 'Verification not approved' end,
      case when new.status = 'approved' then 'You can now post and join journeys.' else coalesce(nullif(new.review_note, ''), 'A moderator could not confirm your details. You can submit again.') end);
  end if;
  return new;
end $$;
create trigger apply_verification_review after update on public.verification_submissions for each row execute function public.apply_verification_review();

-- vehicles
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  vehicle_type text not null check (vehicle_type in ('bike','scooty','car')),
  make_model text not null check (char_length(make_model) between 2 and 60),
  registration_ref text not null check (char_length(registration_ref) between 4 and 20),
  passenger_capacity integer not null check (passenger_capacity between 1 and 6),
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  check (vehicle_type = 'car' or passenger_capacity = 1)
);
create index vehicles_owner_idx on public.vehicles (owner_id, created_at desc);
create index vehicles_review_idx on public.vehicles (review_status, created_at);
grant select, insert, update, delete on public.vehicles to authenticated;
grant all on public.vehicles to service_role;
alter table public.vehicles enable row level security;
create policy "Owner or admin reads vehicles" on public.vehicles for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner adds vehicle" on public.vehicles for insert to authenticated
  with check (owner_id = (select auth.uid()) and review_status = 'pending');
create policy "Admin reviews vehicle" on public.vehicles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Owner removes vehicle" on public.vehicles for delete to authenticated using (owner_id = (select auth.uid()));

-- listings
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('ride','group','request')),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  vehicle_label text,
  transport text not null check (transport in ('bike','scooty','car','auto','cab','any')),
  origin text not null check (char_length(origin) between 2 and 80),
  destination text not null check (char_length(destination) between 2 and 80),
  depart_at timestamptz not null,
  window_minutes integer not null default 0 check (window_minutes between 0 and 240),
  seats_total integer not null check (seats_total between 1 and 6),
  seats_taken integer not null default 0 check (seats_taken >= 0),
  party_size integer not null default 1 check (party_size between 1 and 6),
  contribution_amount numeric(8,2) check (contribution_amount is null or contribution_amount >= 0),
  contribution_kind text not null default 'estimate' check (contribution_kind in ('estimate','agreed')),
  split_method text check (split_method is null or char_length(split_method) <= 120),
  notes text check (notes is null or char_length(notes) <= 400),
  status text not null default 'open' check (status in ('open','forming','full','ready_to_arrange','arranged','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listings_capacity_not_exceeded check (seats_taken <= seats_total)
);
create index listings_owner_idx on public.listings (owner_id, depart_at desc);
create index listings_status_depart_idx on public.listings (status, depart_at);
create index listings_vehicle_idx on public.listings (vehicle_id);
grant select, insert, update on public.listings to authenticated;
grant all on public.listings to service_role;
alter table public.listings enable row level security;
create policy "Students read listings" on public.listings for select to authenticated using (true);
create policy "Verified students post listings" on public.listings for insert to authenticated
  with check (
    owner_id = (select auth.uid()) and status = 'open' and seats_taken = 0
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.verification_status = 'verified' and p.account_status = 'active')
  );
create policy "Owner or admin updates listing" on public.listings for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.guard_listing() returns trigger language plpgsql security definer set search_path = public as $$
declare v_cap integer; v_owner uuid;
begin
  if tg_op = 'INSERT' then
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
  if new.owner_id <> old.owner_id or new.kind <> old.kind then
    raise exception 'Listing owner and type cannot change' using errcode = '42501';
  end if;
  if new.seats_taken <> old.seats_taken and pg_trigger_depth() < 2 then
    raise exception 'Seats taken is managed by Rifi' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_listing before insert or update on public.listings for each row execute function public.guard_listing();

-- members / join requests
create table public.listing_members (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  passenger_count integer not null default 1 check (passenger_count between 1 and 6),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled')),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, user_id)
);
create index listing_members_user_idx on public.listing_members (user_id, created_at desc);
grant select, insert, update on public.listing_members to authenticated;
grant all on public.listing_members to service_role;
alter table public.listing_members enable row level security;

create or replace function public.my_listing_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.listings where owner_id = auth.uid()
  union
  select listing_id from public.listing_members where user_id = auth.uid() and status = 'accepted'
$$;
revoke execute on function public.my_listing_ids() from public, anon;
grant execute on function public.my_listing_ids() to authenticated, service_role;

create policy "Members visible to those involved" on public.listing_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or listing_id in (select id from public.listings where owner_id = (select auth.uid()))
    or (status = 'accepted' and listing_id in (select public.my_listing_ids()))
  );
create policy "Verified students request to join" on public.listing_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.verification_status = 'verified' and p.account_status = 'active')
  );
create policy "Requester or owner updates request" on public.listing_members for update to authenticated
  using (user_id = (select auth.uid()) or listing_id in (select id from public.listings where owner_id = (select auth.uid())))
  with check (user_id = (select auth.uid()) or listing_id in (select id from public.listings where owner_id = (select auth.uid())));

-- blocks (needed by the member guard)
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);
grant select, insert, delete on public.blocks to authenticated;
grant all on public.blocks to service_role;
alter table public.blocks enable row level security;
create policy "Users read own blocks" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "Users add own blocks" on public.blocks for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "Users remove own blocks" on public.blocks for delete to authenticated using (blocker_id = (select auth.uid()));

create or replace function public.guard_listing_member() returns trigger language plpgsql security definer set search_path = public as $$
declare v_l public.listings; v_uid uuid := auth.uid();
begin
  select * into v_l from public.listings where id = new.listing_id for update;
  if not found then raise exception 'Listing not found' using errcode = 'P0002'; end if;
  new.updated_at := now();
  if v_uid is null then return new; end if;
  if tg_op = 'INSERT' then
    if new.user_id = v_l.owner_id then raise exception 'You cannot join your own journey' using errcode = '42501'; end if;
    if v_l.status not in ('open','forming') or v_l.depart_at < now() then
      raise exception 'This journey is no longer accepting requests' using errcode = '42501';
    end if;
    if exists (select 1 from public.blocks where (blocker_id = v_l.owner_id and blocked_id = new.user_id) or (blocker_id = new.user_id and blocked_id = v_l.owner_id)) then
      raise exception 'This journey is not available to you' using errcode = '42501';
    end if;
    if new.passenger_count > v_l.seats_total - v_l.seats_taken then
      raise exception 'Not enough seats left' using errcode = '42501';
    end if;
    new.status := 'pending';
    return new;
  end if;
  if new.listing_id <> old.listing_id or new.user_id <> old.user_id or new.passenger_count <> old.passenger_count then
    raise exception 'A join request cannot be moved or resized' using errcode = '42501';
  end if;
  if new.status is distinct from old.status then
    if v_uid = v_l.owner_id then
      if not ((old.status = 'pending' and new.status in ('accepted','rejected')) or (old.status = 'accepted' and new.status = 'rejected')) then
        raise exception 'That change is not allowed' using errcode = '42501';
      end if;
      if new.status = 'accepted' and new.passenger_count > v_l.seats_total - v_l.seats_taken then
        raise exception 'Not enough seats left' using errcode = '42501';
      end if;
    elsif v_uid = old.user_id then
      if not ((old.status in ('pending','accepted') and new.status = 'cancelled')
              or (old.status = 'cancelled' and new.status = 'pending' and v_l.status in ('open','forming') and v_l.depart_at >= now())) then
        raise exception 'Only the journey owner can accept a request' using errcode = '42501';
      end if;
    else
      raise exception 'That change is not allowed' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger guard_listing_member before insert or update on public.listing_members for each row execute function public.guard_listing_member();

create or replace function public.sync_listing_seats() returns trigger language plpgsql security definer set search_path = public as $$
declare v_id uuid := coalesce(new.listing_id, old.listing_id); v_taken integer; v_l public.listings;
begin
  select coalesce(sum(passenger_count), 0) into v_taken from public.listing_members where listing_id = v_id and status = 'accepted';
  select * into v_l from public.listings where id = v_id;
  if not found then return null; end if;
  update public.listings set
    seats_taken = v_taken,
    status = case
      when v_l.status not in ('open','forming','full','ready_to_arrange') then v_l.status
      when v_taken >= v_l.seats_total then case when v_l.kind = 'group' then 'ready_to_arrange' else 'full' end
      when v_taken > 0 and v_l.kind = 'group' then 'forming'
      else 'open' end
  where id = v_id;

  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, kind, title, body, listing_id)
    values (v_l.owner_id, 'join_request', 'New join request', 'A student asked to join ' || v_l.origin || ' → ' || v_l.destination || '. Nothing is confirmed until you accept.', v_id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'accepted' then
      insert into public.notifications (user_id, kind, title, body, listing_id)
      values (new.user_id, 'accepted', 'Request accepted', 'Your place on ' || v_l.origin || ' → ' || v_l.destination || ' is confirmed.', v_id);
    elsif new.status = 'rejected' then
      insert into public.notifications (user_id, kind, title, body, listing_id)
      values (new.user_id, 'rejected', 'Request declined', 'Your request for ' || v_l.origin || ' → ' || v_l.destination || ' was not accepted.', v_id);
    elsif new.status = 'cancelled' then
      insert into public.notifications (user_id, kind, title, body, listing_id)
      values (v_l.owner_id, 'cancelled', 'A student withdrew', 'A request for ' || v_l.origin || ' → ' || v_l.destination || ' was withdrawn.', v_id);
    elsif new.status = 'pending' then
      insert into public.notifications (user_id, kind, title, body, listing_id)
      values (v_l.owner_id, 'join_request', 'New join request', 'A student asked to join ' || v_l.origin || ' → ' || v_l.destination || '.', v_id);
    end if;
  end if;
  return null;
end $$;
create trigger sync_listing_seats after insert or update or delete on public.listing_members for each row execute function public.sync_listing_seats();

create or replace function public.notify_listing_closed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('cancelled','arranged','completed') then
    insert into public.notifications (user_id, kind, title, body, listing_id)
    select m.user_id, 'listing_' || new.status,
      case new.status when 'cancelled' then 'Journey cancelled' when 'arranged' then 'Group vehicle arranged' else 'Journey completed' end,
      new.origin || ' → ' || new.destination ||
      case new.status when 'cancelled' then ' was cancelled by its organiser.' when 'arranged' then ': the organiser says the vehicle has been arranged outside Rifi.' else ' was marked completed.' end,
      new.id
    from public.listing_members m where m.listing_id = new.id and m.status in ('accepted','pending');
  end if;
  return null;
end $$;
create trigger notify_listing_closed after update on public.listings for each row execute function public.notify_listing_closed();

-- messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_listing_created_idx on public.messages (listing_id, created_at);
create index messages_sender_idx on public.messages (sender_id);
grant select, insert on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;
create policy "Journey members read messages" on public.messages for select to authenticated
  using (listing_id in (select public.my_listing_ids()));
create policy "Journey members send messages" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and listing_id in (select public.my_listing_ids()));

-- reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  listing_id uuid references public.listings(id) on delete set null,
  category text not null check (category in ('safety','harassment','no_show','fake_listing','other')),
  description text not null check (char_length(description) between 5 and 2000),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  resolution_note text,
  created_at timestamptz not null default now()
);
create index reports_reporter_idx on public.reports (reporter_id, created_at desc);
create index reports_status_idx on public.reports (status, created_at);
create index reports_reported_user_idx on public.reports (reported_user_id);
create index reports_listing_idx on public.reports (listing_id);
grant select, insert, update on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Reporter or admin reads reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Students file reports" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');
create policy "Admin resolves reports" on public.reports for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- transit
create table public.transit_stops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  stop_type text not null check (stop_type in ('campus','bus','rail','metro')),
  area text not null,
  transfer_note text,
  source text not null,
  data_updated_at date not null,
  sort_order integer not null default 0
);
create table public.transit_routes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mode text not null check (mode in ('bus','rail','metro')),
  description text not null,
  stop_names text[] not null default '{}',
  source text not null,
  data_updated_at date not null,
  sort_order integer not null default 0
);
grant select on public.transit_stops, public.transit_routes to anon, authenticated;
grant all on public.transit_stops, public.transit_routes to service_role;
alter table public.transit_stops enable row level security;
alter table public.transit_routes enable row level security;
create policy "Anyone reads transit stops" on public.transit_stops for select to anon, authenticated using (true);
create policy "Anyone reads transit routes" on public.transit_routes for select to anon, authenticated using (true);

insert into public.transit_stops (name, stop_type, area, transfer_note, source, data_updated_at, sort_order) values
  ('CMR College Gate', 'campus', 'Kandlakoya', 'Campus pickup point on Medchal Road.', 'Rifi pilot starter list', '2026-12-01', 1),
  ('Kandlakoya Bus Stop', 'bus', 'Kandlakoya', 'Nearest city-bus stop on the NH 44 Medchal road.', 'Rifi pilot starter list', '2026-12-01', 2),
  ('Medchal Bus Station', 'bus', 'Medchal', 'City and district buses towards Secunderabad.', 'Rifi pilot starter list', '2026-12-01', 3),
  ('Medchal Railway Station', 'rail', 'Medchal', 'Suburban and passenger trains on the Secunderabad–Medchal line.', 'Rifi pilot starter list', '2026-12-01', 4),
  ('Gundlapochampally Railway Station', 'rail', 'Gundlapochampally', 'Closest rail halt south of Kandlakoya.', 'Rifi pilot starter list', '2026-12-01', 5),
  ('Kompally Bus Stop', 'bus', 'Kompally', 'Common drop point for shared autos from campus.', 'Rifi pilot starter list', '2026-12-01', 6),
  ('Suchitra Circle', 'bus', 'Suchitra', 'Interchange for buses towards Bowenpally and Secunderabad.', 'Rifi pilot starter list', '2026-12-01', 7),
  ('JBS Parade Ground Metro Station', 'metro', 'Secunderabad', 'Hyderabad Metro Green Line terminal beside Jubilee Bus Station.', 'Rifi pilot starter list', '2026-12-01', 8),
  ('Secunderabad Junction', 'rail', 'Secunderabad', 'Main rail hub; metro station nearby.', 'Rifi pilot starter list', '2026-12-01', 9);

insert into public.transit_routes (name, mode, description, stop_names, source, data_updated_at, sort_order) values
  ('Medchal road bus corridor', 'bus', 'City buses along NH 44 between Medchal and Secunderabad pass Kandlakoya. Check the operator for route numbers and timings.',
    array['Medchal Bus Station','Kandlakoya Bus Stop','Kompally Bus Stop','Suchitra Circle','Secunderabad Junction'], 'Rifi pilot starter list', '2026-12-01', 1),
  ('Secunderabad–Medchal rail line', 'rail', 'Suburban and passenger trains link Medchal and Gundlapochampally with Secunderabad. Check the railway for current timings.',
    array['Medchal Railway Station','Gundlapochampally Railway Station','Secunderabad Junction'], 'Rifi pilot starter list', '2026-12-01', 2),
  ('Metro connection via JBS', 'metro', 'From Suchitra or Secunderabad, the Hyderabad Metro Green Line starts at JBS Parade Ground.',
    array['Suchitra Circle','JBS Parade Ground Metro Station'], 'Rifi pilot starter list', '2026-12-01', 3);

-- home chart
create or replace function public.departures_by_day() returns table (day date, total bigint)
language sql stable security invoker set search_path = public as $$
  select (depart_at at time zone 'Asia/Kolkata')::date as day, count(*) as total
  from public.listings
  where status in ('open','forming','full','ready_to_arrange','arranged')
    and depart_at >= now() and depart_at < now() + interval '7 days'
  group by 1 order by 1
$$;
revoke execute on function public.departures_by_day() from public, anon;
grant execute on function public.departures_by_day() to authenticated, service_role;
