-- Removing a person failed as soon as they had made a request, swap or shopping entry,
-- which left their access in place. Keep the history and forget who made it.
alter table request alter column created_by drop not null,
  drop constraint request_created_by_fkey,
  add constraint request_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;
alter table swap_proposal alter column created_by drop not null,
  drop constraint swap_proposal_created_by_fkey,
  add constraint swap_proposal_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;
alter table allocation_change alter column changed_by drop not null,
  drop constraint allocation_change_changed_by_fkey,
  add constraint allocation_change_changed_by_fkey foreign key (changed_by) references auth.users(id) on delete set null;
alter table shopping_item alter column created_by drop not null,
  drop constraint shopping_item_created_by_fkey,
  add constraint shopping_item_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null,
  drop constraint shopping_item_bought_by_fkey,
  add constraint shopping_item_bought_by_fkey foreign key (bought_by) references auth.users(id) on delete set null;
alter table shopping_item_log alter column created_by drop not null,
  drop constraint shopping_item_log_created_by_fkey,
  add constraint shopping_item_log_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;

-- profile.email always follows the sign-in email, whoever changes it
create or replace function sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profile set email = new.email where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_email_change on auth.users;
create trigger on_auth_email_change after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();
update profile p set email = u.email from auth.users u
where u.id = p.id and u.email is not null and p.email is distinct from u.email;

-- The shopping list is shared: any member may fix or remove an entry
alter policy "auth users delete shopping" on shopping_item
  using ((select get_my_household_id()) is not null);

-- Notifications are written by the service role; people only mark their own as read
revoke insert, update, delete on notification from authenticated, anon;
grant update (read) on notification to authenticated;
