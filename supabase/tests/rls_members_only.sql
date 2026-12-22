-- RLS: a signed-in user without a profile (any Google account) sees and changes nothing;
-- a member still reads everything the app needs.
-- Runs inside a transaction that is always rolled back, so it is safe against any DB.
-- Usage: psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_members_only.sql
begin;

create temp table rls_results (check_name text, passed boolean, detail text) on commit drop;
grant all on rls_results to authenticated;

do $$
declare
  v_head uuid;
  v_house uuid;
  v_stranger uuid := gen_random_uuid();
  t text;
  n int;
begin
  select id into v_head from profile where role = 'head' limit 1;
  select id into v_house from house limit 1;
  insert into auth.users (id, email, aud, role)
  values (v_stranger, 'stranger@example.com', 'authenticated', 'authenticated');
  insert into shopping_item (house_id, name, created_by) values (v_house, 'x', v_head);
  insert into shopping_item_log (house_id, action, item_name, created_by)
  values (v_house, 'bought', 'x', v_head);
  set local role authenticated;

  perform set_config('request.jwt.claims', json_build_object('sub', v_stranger, 'role', 'authenticated')::text, true);
  foreach t in array array['house', 'household', 'profile', 'year', 'week_allocation', 'day_release',
    'day_plan', 'request', 'swap_proposal', 'allocation_change', 'shopping_item', 'shopping_item_log'] loop
    execute format('select count(*) from %I', t) into n;
    insert into rls_results values ('stranger cannot read ' || t, n = 0, n || ' rows');
  end loop;

  begin
    insert into shopping_item (house_id, name, created_by) values (v_house, 'y', v_stranger);
    insert into rls_results values ('stranger cannot add shopping', false, 'insert succeeded');
  exception when insufficient_privilege then
    insert into rls_results values ('stranger cannot add shopping', true, 'rejected');
  end;
  update shopping_item set name = 'z';
  get diagnostics n = row_count;
  insert into rls_results values ('stranger cannot edit shopping', n = 0, n || ' rows');
  delete from shopping_item_log;
  get diagnostics n = row_count;
  insert into rls_results values ('stranger cannot delete shopping log', n = 0, n || ' rows');

  perform set_config('request.jwt.claims', json_build_object('sub', v_head, 'role', 'authenticated')::text, true);
  foreach t in array array['house', 'household', 'profile', 'year', 'week_allocation',
    'shopping_item', 'shopping_item_log'] loop
    execute format('select count(*) from %I', t) into n;
    insert into rls_results values ('member can read ' || t, n > 0, n || ' rows');
  end loop;
  insert into shopping_item (house_id, name, created_by) values (v_house, 'y', v_head);
  update shopping_item set bought_at = now() where name = 'y';
  get diagnostics n = row_count;
  insert into rls_results values ('member can add and buy shopping', n = 1, n || ' rows');
end $$;

reset role;
select case when passed then 'PASS' else 'FAIL' end as result, check_name, detail from rls_results;

do $$
begin
  if exists (select 1 from rls_results where not passed) then
    raise exception 'RLS members-only checks failed (see table above)';
  end if;
end $$;

rollback;
