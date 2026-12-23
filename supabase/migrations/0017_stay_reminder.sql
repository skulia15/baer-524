-- Heads are reminded of their family's week before it starts. The app inserts the
-- notification before it sends the email, so the index also keeps the email from going out
-- twice: Vercel may deliver a scheduled run more than once.
alter table notification drop constraint notification_type_check,
  add constraint notification_type_check check (type in ('release', 'request_received', 'request_resolved', 'swap_received', 'swap_resolved', 'allocation_changed', 'member_action_pending', 'auto_cancelled', 'stay_reminder'));

create unique index notification_stay_reminder_once on notification(user_id, reference_id)
  where type = 'stay_reminder';
