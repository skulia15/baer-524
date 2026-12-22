-- Google sign-in lets anyone with a Google account become an `authenticated` user, so
-- being signed in no longer implies being family. Access now requires a profile, which
-- only the service role can create (invite sign-up, admin).
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and cmd = 'SELECT' and tablename in (
      'house', 'household', 'year', 'week_allocation', 'day_release', 'day_plan', 'request',
      'swap_proposal', 'allocation_change', 'shopping_item', 'shopping_item_log'
    )
  loop
    execute format(
      'alter policy %I on public.%I using ((select get_my_household_id()) is not null)',
      p.policyname, p.tablename
    );
  end loop;
end $$;

alter policy "profile_read" on profile using (
  id = (select auth.uid())
  or household_id = (select get_my_household_id())
  or is_head()
  or (role = 'head' and (select get_my_household_id()) is not null)
);

alter policy "auth users insert shopping" on shopping_item
  with check ((select get_my_household_id()) is not null);
alter policy "auth users update shopping" on shopping_item
  using ((select get_my_household_id()) is not null);
alter policy "auth users delete shopping" on shopping_item
  using (created_by = auth.uid() and (select get_my_household_id()) is not null);
alter policy "auth users insert shopping log" on shopping_item_log
  with check ((select get_my_household_id()) is not null);
alter policy "auth users delete shopping log" on shopping_item_log
  using (action = 'bought' and (select get_my_household_id()) is not null);
