import 'server-only'
import { formatWeekRange, today, weekDates } from '@/lib/dates'
import { headsOf, isTrial, notify } from '@/lib/notify'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { createServiceClient } from '@/lib/supabase/service'

/** Weeks start on Thursdays, so this is the Monday of the week before */
const DAYS_AHEAD = 10

/**
 * Asks each family whose week is coming up to confirm its days or free them, once per week.
 * Families that have confirmed any day, or have none left to decide on, are left alone.
 */
export async function sendStayReminders() {
  const service = createServiceClient()
  const now = today()
  const until = new Date(Date.parse(now) + DAYS_AHEAD * 86400000).toISOString().slice(0, 10)

  const weeks = rows(
    await service
      .from('week_allocation')
      .select('id, week_number, week_start, week_end, household_id, year:year_id(year)')
      .eq('type', 'household')
      .gt('week_start', now)
      .lte('week_start', until),
  )
  const ids = weeks.map((w) => w.id)
  if (ids.length === 0) return

  // In a trial the families see nothing: the admin gets the in-app notice as well as the email
  const admins = isTrial()
    ? rows(
        await service
          .from('profile')
          .select('id, email')
          .eq('email', process.env.ADMIN_EMAIL ?? ''),
      )
    : null

  const [plans, releases, reminders] = await Promise.all([
    service
      .from('day_plan')
      .select('week_allocation_id, household_id')
      .in('week_allocation_id', ids),
    service.from('day_release').select('week_allocation_id').in('week_allocation_id', ids),
    service
      .from('notification')
      .select('user_id, reference_id')
      .eq('type', 'stay_reminder')
      .in('reference_id', ids),
  ])
  const planRows = rows(plans)
  const releaseRows = rows(releases)
  const reminderRows = rows(reminders)

  for (const week of weeks) {
    const isConfirmed = planRows.some(
      (p) => p.week_allocation_id === week.id && p.household_id === week.household_id,
    )
    const givenUp = releaseRows.filter((r) => r.week_allocation_id === week.id).length
    if (isConfirmed || givenUp === weekDates(week.week_start).length) continue

    const heads = await headsOf(week.household_id)
    const saveFor = admins ?? heads
    // By person, so reminders from a trial don't hold back the families' own
    const isReminded = reminderRows.some(
      (n) => n.reference_id === week.id && saveFor.some((p) => p.id === n.user_id),
    )
    if (isReminded) continue

    const { year } = week.year as unknown as { year: number }
    const range = formatWeekRange(week.week_start, week.week_end)
    await notify(heads, {
      type: 'stay_reminder',
      message: `Vikan ykkar í Bæ er ${range}. Staðfestið dagana sem þið ætlið að nota og gerið hina lausa.`,
      reference: { type: 'week_allocation', id: week.id },
      email: {
        subject: 'Vikan ykkar í Bæ nálgast',
        path: weekHref(year, week.week_number),
        trial: true,
      },
      once: true,
      saveFor,
    })
  }
}
