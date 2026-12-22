-- Booking transactions (0015): what they change and what they refuse.
-- Runs inside a transaction that is always rolled back, so it is safe against any DB.
-- Usage: psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/booking_functions.sql
begin;

create temp table results (check_name text, passed boolean, detail text) on commit drop;

do $$
declare
  u uuid := gen_random_uuid();
  y2 uuid; ho uuid; ha uuid; hb uuid; hc uuid; y uuid; w1 uuid; w2 uuid; w3 uuid;
  s1 uuid; s2 uuid; r1 uuid; r2 uuid; d uuid; j jsonb; n int;
  week1 date[] := array(select date '2099-01-01' + i from generate_series(0, 6) i);
  week2 date[] := array(select date '2099-01-08' + i from generate_series(0, 6) i);
  week3 date[] := array(select date '2099-01-15' + i from generate_series(0, 6) i);
begin
  insert into auth.users (id, email, aud, role) values (u, u || '@old.example.com', 'authenticated', 'authenticated');
  insert into house (name) values ('t') returning id into ho;
  insert into household (house_id, name, color) values (ho, 'A', '#1') returning id into ha;
  insert into household (house_id, name, color) values (ho, 'B', '#2') returning id into hb;
  insert into household (house_id, name, color) values (ho, 'C', '#3') returning id into hc;
  insert into profile (id, email, name, household_id, role) values (u, u || '@old.example.com', 'U', ha, 'member');
  insert into year (house_id, year, rotation_order) values (ho, 2099, array[ha, hb, hc]) returning id into y;
  insert into week_allocation (year_id, week_number, week_start, week_end, type, household_id)
  values (y, 1, week1[1], week1[7], 'household', ha) returning id into w1;
  insert into week_allocation (year_id, week_number, week_start, week_end, type, household_id)
  values (y, 2, week2[1], week2[7], 'household', hb) returning id into w2;
  insert into week_allocation (year_id, week_number, week_start, week_end, type, household_id)
  values (y, 3, week3[1], week3[7], 'household', hc) returning id into w3;

  -- A offers week 1 to both B and C
  insert into day_release (week_allocation_id, date, status) values (w1, week1[1], 'released');
  insert into swap_proposal (year_id, household_a_id, allocation_a_id, days_a, household_b_id, allocation_b_id, days_b, status, created_by)
  values (y, ha, w1, week1, hb, w2, week2, 'pending_other_head', u) returning id into s1;
  insert into swap_proposal (year_id, household_a_id, allocation_a_id, days_a, household_b_id, allocation_b_id, days_b, status, created_by)
  values (y, ha, w1, week1, hc, w3, week3, 'pending_other_head', u) returning id into s2;
  insert into request (year_id, requesting_household_id, target_week_allocation_id, requested_days, status, created_by)
  values (y, hc, w1, week1[1:1], 'pending_releasing_head', u) returning id into r1;

  j := approve_swap(s1, hc);
  insert into results values ('only household B can approve', j ->> 'status' = 'not_yours', j::text);
  j := approve_swap(s1, hb);
  insert into results values ('full swap succeeds', j ->> 'status' = 'ok' and jsonb_array_length(j -> 'cancelled') = 2, j::text);
  select count(*) into n from week_allocation where (id = w1 and household_id = hb) or (id = w2 and household_id = ha);
  insert into results values ('full swap moves both weeks', n = 2, n::text);
  select count(*) into n from day_release where week_allocation_id = w1;
  insert into results values ('full swap clears released days', n = 0, n::text);
  select count(*) into n from swap_proposal where id = s2 and status = 'cancelled' and cancel_reason = 'taken';
  insert into results values ('competing swap is cancelled', n = 1, n::text);
  j := approve_swap(s1, hb);
  insert into results values ('a swap is approved once', j ->> 'status' = 'not_pending', j::text);
  update swap_proposal set status = 'pending_other_head' where id = s2;
  j := approve_swap(s2, hc);
  insert into results values ('cannot give away a week that moved', j ->> 'status' = 'week_moved', j::text);

  -- partial swap: one day each
  insert into swap_proposal (year_id, household_a_id, allocation_a_id, days_a, household_b_id, allocation_b_id, days_b, status, created_by)
  values (y, ha, w2, week2[1:1], hc, w3, week3[1:1], 'pending_other_head', u) returning id into s1;
  j := approve_swap(s1, hc);
  select count(*) into n from day_release where status = 'claimed'
    and ((week_allocation_id = w2 and date = week2[1] and claimed_by_household_id = hc)
      or (week_allocation_id = w3 and date = week3[1] and claimed_by_household_id = ha));
  insert into results values ('partial swap claims both days', j ->> 'status' = 'ok' and n = 2, j::text);
  insert into swap_proposal (year_id, household_a_id, allocation_a_id, days_a, household_b_id, allocation_b_id, days_b, status, created_by)
  values (y, ha, w2, week2[1:2], hc, w3, week3[2:2], 'pending_other_head', u) returning id into s1;
  j := approve_swap(s1, hc);
  insert into results values ('taken day blocks a swap', j ->> 'status' = 'taken', j::text);

  -- two requests for overlapping days
  insert into day_release (week_allocation_id, date, status) select w3, x, 'released' from unnest(week3[3:5]) x;
  insert into request (year_id, requesting_household_id, target_week_allocation_id, requested_days, status, created_by)
  values (y, ha, w3, week3[3:4], 'pending_releasing_head', u) returning id into r1;
  insert into request (year_id, requesting_household_id, target_week_allocation_id, requested_days, status, created_by)
  values (y, hb, w3, week3[4:5], 'pending_own_head', u) returning id into r2;
  j := approve_request(r1, hb);
  insert into results values ('only the week owner can approve', j ->> 'status' = 'not_yours', j::text);
  j := approve_request(r1, hc);
  insert into results values ('request approval cancels the overlap', j ->> 'status' = 'ok' and j -> 'cancelled' -> 0 ->> 'id' = r2::text, j::text);
  select count(*) into n from day_release where week_allocation_id = w3 and claimed_by_household_id = ha;
  insert into results values ('request claims the days', n = 3, n::text);

  -- retract
  insert into request (year_id, requesting_household_id, target_week_allocation_id, requested_days, status, created_by)
  values (y, hb, w3, week3[5:5], 'pending_releasing_head', u) returning id into r2;
  select id into d from day_release where week_allocation_id = w3 and date = week3[5];
  j := retract_release(array[d], ha);
  insert into results values ('cannot retract another family''s day', j ->> 'status' = 'not_released', j::text);
  j := retract_release(array[d], hc);
  select count(*) into n from request where id = r2 and cancel_reason = 'retracted';
  insert into results values ('retract cancels waiting requests', j ->> 'status' = 'ok' and n = 1, j::text);
  select id into d from day_release where week_allocation_id = w3 and date = week3[3];
  j := retract_release(array[d], hc);
  insert into results values ('cannot retract a taken day', j ->> 'status' = 'not_released', j::text);

  -- past days
  insert into request (year_id, requesting_household_id, target_week_allocation_id, requested_days, status, created_by)
  values (y, ha, w3, array[date '2020-01-01'], 'pending_releasing_head', u) returning id into r1;
  j := approve_request(r1, hc);
  insert into results values ('past days cannot be approved', j ->> 'status' = 'past', j::text);

  -- spring week keeps the swapped owners
  perform set_spring_week(y, 1, u);
  perform set_spring_week(y, 3, u);
  select count(*) into n from week_allocation
  where (id = w1 and type = 'household' and household_id = hb) or (id = w3 and type = 'shared_spring' and household_id = hc);
  insert into results values ('spring week moves without touching owners', n = 2, n::text);

  -- deleting the person keeps the history, and email follows sign-in
  update auth.users set email = u || '@new.example.com' where id = u;
  select count(*) into n from profile where id = u and email = u || '@new.example.com';
  insert into results values ('profile email follows sign-in email', n = 1, n::text);
  delete from auth.users where id = u;
  select count(*) into n from request where year_id = y and created_by is null;
  insert into results values ('user with history can be deleted', n > 0, n::text);

  -- rotation: replaced in one go, or not at all
  begin
    perform replace_rotation(jsonb_build_array(jsonb_build_object('id', y, 'rotation_order', jsonb_build_array(hb, ha, hc),
      'weeks', jsonb_build_array(jsonb_build_object('week_number', 1, 'week_start', '2099-01-01', 'week_end', '2099-01-07', 'type', 'bogus')))), null);
    insert into results values ('bad rotation is rejected', false, 'succeeded');
  exception when check_violation then
    select count(*) into n from week_allocation where year_id = y;
    insert into results values ('failed rotation keeps the old weeks', n = 3, n::text);
  end;
  perform replace_rotation(jsonb_build_array(jsonb_build_object('id', y, 'rotation_order', jsonb_build_array(hb, ha, hc),
    'weeks', jsonb_build_array(jsonb_build_object('week_number', 1, 'week_start', '2099-01-01', 'week_end', '2099-01-07', 'type', 'household', 'household_id', hb)))), null);
  select count(*) into n from week_allocation w join year on year.id = w.year_id
  where w.year_id = y and w.household_id = hb and rotation_order[1] = hb;
  insert into results values ('rotation replaces the weeks', n = 1, n::text);

  -- replacing one year undoes the half of a swap that lies in the next
  insert into year (house_id, year, rotation_order) values (ho, 2100, array[ha, hb, hc]) returning id into y2;
  select id into w1 from week_allocation where year_id = y;
  insert into week_allocation (year_id, week_number, week_start, week_end, type, household_id)
  values (y2, 1, week2[1], week2[7], 'household', hb) returning id into w2;
  insert into week_allocation (year_id, week_number, week_start, week_end, type, household_id)
  values (y2, 2, week3[1], week3[7], 'household', hc) returning id into w3;
  insert into day_release (week_allocation_id, date, status, claimed_by_household_id) values (w3, week3[1], 'claimed', hb);
  insert into swap_proposal (year_id, household_a_id, allocation_a_id, days_a, household_b_id, allocation_b_id, days_b, status)
  values (y, hb, w1, week1, ha, w2, week2, 'approved'), (y, hb, w1, week1[1:1], hc, w3, week3[1:1], 'approved');
  perform replace_rotation(jsonb_build_array(jsonb_build_object('id', y, 'rotation_order', jsonb_build_array(hc, ha, hb),
    'weeks', '[]'::jsonb)), null);
  insert into results values ('replacing a year returns swapped weeks and days in others',
    exists (select 1 from week_allocation where id = w2 and household_id = ha)
    and not exists (select 1 from day_release where week_allocation_id = w3), '');

  insert into results values ('clients cannot call the functions',
    not has_function_privilege('authenticated', 'approve_swap(uuid, uuid)', 'execute')
    and not has_function_privilege('anon', 'replace_rotation(jsonb, uuid)', 'execute')
    and has_function_privilege('service_role', 'approve_swap(uuid, uuid)', 'execute'), '');
end $$;

select case when passed then 'PASS' else 'FAIL' end as result, check_name, detail from results;

do $$
begin
  if exists (select 1 from results where not passed) then
    raise exception 'Booking function checks failed (see table above)';
  end if;
end $$;

rollback;
