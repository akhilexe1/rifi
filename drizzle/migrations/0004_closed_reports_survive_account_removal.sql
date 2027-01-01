create or replace function public.guard_review() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'verification_submissions' then
    if old.status <> 'pending' then
      raise exception 'This verification was already reviewed' using errcode = '42501';
    end if;
  elsif tg_table_name = 'reports' then
    if old.status <> 'open' and (new.status is distinct from old.status
        or new.resolution_note is distinct from old.resolution_note
        or new.description is distinct from old.description
        or new.category is distinct from old.category
        or new.reporter_id is distinct from old.reporter_id) then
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