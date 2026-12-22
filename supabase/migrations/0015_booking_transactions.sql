-- Multi-step booking changes as single transactions, so they apply fully or not at all
-- and two people acting at once cannot both win. Called by server actions with the
-- service role, after they have checked who the caller is.
-- Additive: safe to run before the app version that uses it is deployed.

-- Why a request or swap was cancelled. Null: its sender withdrew it.
alter table request add column if not exists cancel_reason text
  check (cancel_reason in ('taken', 'retracted', 'week_moved'));
alter table swap_proposal add column if not exists cancel_reason text
  check (cancel_reason in ('taken', 'retracted', 'week_moved'));

-- Until now nothing recorded it. A request cancelled in the same moment as an overlapping
-- one was approved lost its days to that one.
update request r set cancel_reason = 'taken'
where r.status = 'cancelled' and r.cancel_reason is null and exists (
  select 1 from request a
  where a.status = 'approved' and a.target_week_allocation_id = r.target_week_allocation_id
    and a.requested_days && r.requested_days
    and r.resolved_at - a.resolved_at between interval '0' and interval '10 seconds'
);

-- Cancels every pending request and swap touching `p_days` of a week.
-- Returns what was cancelled, so the app can tell the senders.
create or replace function cancel_pending(p_allocation uuid, p_days date[], p_reason text)
returns jsonb
language sql
set search_path = public
as $$
  with requests as (
    update request
    set status = 'cancelled', cancel_reason = p_reason, resolved_at = now()
    where target_week_allocation_id = p_allocation
      and requested_days && p_days
      and status in ('pending_own_head', 'pending_releasing_head')
    returning id, created_by
  ), swaps as (
    update swap_proposal
    set status = 'cancelled', cancel_reason = p_reason, resolved_at = now()
    where ((allocation_a_id = p_allocation and days_a && p_days)
        or (allocation_b_id = p_allocation and days_b && p_days))
      and status in ('pending_own_head', 'pending_other_head')
    returning id, created_by
  )
  select coalesce(jsonb_agg(c), '[]') from (
    select id, created_by, 'request' as type from requests
    union all
    select id, created_by, 'swap_proposal' from swaps
  ) c
$$;

-- Final approval of a request by the household that released the days.
-- status: ok | not_pending | not_yours | past | taken
create or replace function approve_request(p_request uuid, p_household uuid)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  r request;
  v_claimed int;
begin
  -- One booking change at a time, so changes that touch the same weeks cannot deadlock
  perform pg_advisory_xact_lock(524);
  select * into r from request where id = p_request for update;
  if not found or r.status <> 'pending_releasing_head' then
    return jsonb_build_object('status', 'not_pending');
  end if;
  perform 1 from week_allocation
  where id = r.target_week_allocation_id and household_id = p_household for update;
  if not found then return jsonb_build_object('status', 'not_yours'); end if;
  if exists (select 1 from unnest(r.requested_days) d where d < (now() at time zone 'utc')::date) then
    return jsonb_build_object('status', 'past');
  end if;

  perform 1 from day_release
  where week_allocation_id = r.target_week_allocation_id
    and date = any (r.requested_days) and status = 'released'
  for update;
  get diagnostics v_claimed = row_count;
  if v_claimed <> (select count(distinct d) from unnest(r.requested_days) d) then
    return jsonb_build_object('status', 'taken');
  end if;

  update day_release
  set status = 'claimed', claimed_by_household_id = r.requesting_household_id
  where week_allocation_id = r.target_week_allocation_id and date = any (r.requested_days);
  update request set status = 'approved', resolved_at = now() where id = r.id;

  return jsonb_build_object('status', 'ok',
    'cancelled', cancel_pending(r.target_week_allocation_id, r.requested_days, 'taken'));
end $$;

-- Final approval of a swap by household B. Two whole weeks change owner; otherwise each
-- side's chosen days are claimed by the other household.
-- status: ok | not_pending | not_yours | week_moved | past | taken
create or replace function approve_swap(p_swap uuid, p_household uuid)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  s swap_proposal;
  a week_allocation;
  b week_allocation;
  week_a date[];
  week_b date[];
begin
  -- One booking change at a time, so changes that touch the same weeks cannot deadlock
  perform pg_advisory_xact_lock(524);
  select * into s from swap_proposal where id = p_swap for update;
  if not found or s.status <> 'pending_other_head' then
    return jsonb_build_object('status', 'not_pending');
  end if;
  if s.household_b_id <> p_household then return jsonb_build_object('status', 'not_yours'); end if;

  select * into a from week_allocation where id = s.allocation_a_id;
  select * into b from week_allocation where id = s.allocation_b_id;
  if a.household_id is distinct from s.household_a_id
    or b.household_id is distinct from s.household_b_id then
    return jsonb_build_object('status', 'week_moved');
  end if;
  if exists (select 1 from unnest(s.days_a || s.days_b) d
             where d < (now() at time zone 'utc')::date) then
    return jsonb_build_object('status', 'past');
  end if;
  if exists (select 1 from day_release where status = 'claimed'
             and ((week_allocation_id = a.id and date = any (s.days_a))
               or (week_allocation_id = b.id and date = any (s.days_b)))) then
    return jsonb_build_object('status', 'taken');
  end if;

  week_a := array(select a.week_start + i from generate_series(0, 6) i);
  week_b := array(select b.week_start + i from generate_series(0, 6) i);

  if s.days_a @> week_a and s.days_b @> week_b then
    update week_allocation set household_id = s.household_b_id where id = a.id;
    update week_allocation set household_id = s.household_a_id where id = b.id;
    -- What the old owner planned or offered no longer holds for the new one
    delete from day_release where week_allocation_id in (a.id, b.id) and status = 'released';
    delete from day_plan
    where (week_allocation_id = a.id and household_id = s.household_a_id and a.type = 'household')
       or (week_allocation_id = b.id and household_id = s.household_b_id and b.type = 'household');
  else
    insert into day_release (week_allocation_id, date, status, claimed_by_household_id)
    select a.id, d, 'claimed', s.household_b_id from unnest(s.days_a) d
    union
    select b.id, d, 'claimed', s.household_a_id from unnest(s.days_b) d
    on conflict (week_allocation_id, date) do update
    set status = excluded.status, claimed_by_household_id = excluded.claimed_by_household_id;
  end if;

  update swap_proposal set status = 'approved', resolved_at = now() where id = s.id;

  return jsonb_build_object('status', 'ok', 'cancelled',
    cancel_pending(a.id, s.days_a, 'taken') || cancel_pending(b.id, s.days_b, 'taken'));
end $$;

-- Takes released days back and cancels the requests waiting for them.
-- status: ok | not_released
create or replace function retract_release(p_days uuid[], p_household uuid)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_cancelled jsonb := '[]';
  v_count int;
  w record;
begin
  -- One booking change at a time, so changes that touch the same weeks cannot deadlock
  perform pg_advisory_xact_lock(524);
  perform 1 from day_release d join week_allocation wa on wa.id = d.week_allocation_id
  where d.id = any (p_days) and d.status = 'released' and wa.household_id = p_household
  for update of d;
  get diagnostics v_count = row_count;
  if v_count = 0 or v_count <> cardinality(p_days) then
    return jsonb_build_object('status', 'not_released');
  end if;

  for w in
    with gone as (delete from day_release where id = any (p_days) returning week_allocation_id, date)
    select week_allocation_id as id, array_agg(date) as days from gone group by 1
  loop
    -- Only requests depend on the days being released; swaps stand on their own
    with c as (
      update request
      set status = 'cancelled', cancel_reason = 'retracted', resolved_at = now()
      where target_week_allocation_id = w.id and requested_days && w.days
        and status in ('pending_own_head', 'pending_releasing_head')
      returning id, created_by, 'request' as type
    )
    select v_cancelled || coalesce(jsonb_agg(c), '[]') into v_cancelled from c;
  end loop;

  return jsonb_build_object('status', 'ok', 'cancelled', v_cancelled);
end $$;

-- Replaces the rotation order and weeks of one or more years, removing their bookings.
-- p_years: [{ "id", "rotation_order": [household ids], "weeks": [week_allocation rows] }]
create or replace function replace_rotation(p_years jsonb, p_user uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  y jsonb;
  v_id uuid;
  v_order uuid[];
  v_today date := (now() at time zone 'utc')::date;
begin
  -- One booking change at a time, so changes that touch the same weeks cannot deadlock
  perform pg_advisory_xact_lock(524);
  for y in select * from jsonb_array_elements(p_years) loop
    v_id := y ->> 'id';
    v_order := array(select jsonb_array_elements_text(y -> 'rotation_order')::uuid);

    insert into allocation_change (year_id, changed_by, change_type, old_value, new_value)
    select id, p_user, 'rotation_order', to_jsonb(rotation_order), to_jsonb(v_order)
    from year where id = v_id;
    update year set rotation_order = v_order where id = v_id;

    -- An approved swap can reach into a neighbouring year. Its half there must be undone
    -- too, or one family would keep days it no longer gives anything for.
    with halves as (
      select allocation_a_id as id, days_a as days, household_a_id as old_owner,
        household_b_id as new_owner, cardinality(days_a) = 7 and cardinality(days_b) = 7 as whole
      from swap_proposal where status = 'approved'
        and allocation_b_id in (select id from week_allocation where year_id = v_id)
      union all
      select allocation_b_id, days_b, household_b_id,
        household_a_id, cardinality(days_a) = 7 and cardinality(days_b) = 7
      from swap_proposal where status = 'approved'
        and allocation_a_id in (select id from week_allocation where year_id = v_id)
    ), days_back as (
      delete from day_release d using halves h
      where not h.whole and d.week_allocation_id = h.id and d.date = any (h.days)
        and d.date >= v_today and d.claimed_by_household_id = h.new_owner
    )
    update week_allocation w set household_id = h.old_owner from halves h
    where h.whole and w.id = h.id and w.week_end >= v_today and w.household_id = h.new_owner;

    -- Match on the weeks and not on year_id, for the same reason
    delete from swap_proposal where year_id = v_id
      or allocation_a_id in (select id from week_allocation where year_id = v_id)
      or allocation_b_id in (select id from week_allocation where year_id = v_id);
    delete from request where year_id = v_id;
    delete from week_allocation where year_id = v_id;
    insert into week_allocation (year_id, week_number, week_start, week_end, type, household_id)
    select v_id, week_number, week_start, week_end, type, household_id
    from jsonb_populate_recordset(null::week_allocation, y -> 'weeks');
  end loop;
end $$;

-- Moves the spring shared week. Only the type of the two weeks involved changes:
-- owners stay, so approved swaps survive.
create or replace function set_spring_week(p_year uuid, p_week int, p_user uuid)
returns void
language plpgsql
set search_path = public
as $$
begin
  -- One booking change at a time, so changes that touch the same weeks cannot deadlock
  perform pg_advisory_xact_lock(524);
  insert into allocation_change (year_id, changed_by, change_type, old_value, new_value)
  select id, p_user, 'spring_week', to_jsonb(spring_shared_week_number), to_jsonb(p_week)
  from year where id = p_year;
  update year set spring_shared_week_number = p_week where id = p_year;
  update week_allocation set type = 'household'
  where year_id = p_year and type = 'shared_spring' and week_number is distinct from p_week;
  update week_allocation set type = 'shared_spring'
  where year_id = p_year and type = 'household' and week_number = p_week;
end $$;

do $$
declare
  f text;
begin
  foreach f in array array['cancel_pending(uuid, date[], text)', 'approve_request(uuid, uuid)',
    'approve_swap(uuid, uuid)', 'retract_release(uuid[], uuid)', 'replace_rotation(jsonb, uuid)',
    'set_spring_week(uuid, int, uuid)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
