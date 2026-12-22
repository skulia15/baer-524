import 'server-only'
import type { CalendarWeek } from '@/lib/calendar'
import { today } from '@/lib/dates'
import { type NextStay, nextStay } from '@/lib/next-stay'
import { openReleases } from '@/lib/open-releases'
import { rows } from '@/lib/query'
import { rotationYear } from '@/lib/rotation-year'
import type { createClient } from '@/lib/supabase/server'
import type { DayRelease } from '@/types/db'

type Supabase = Awaited<ReturnType<typeof createClient>>

/** Weeks of this and next rotation year that have not ended, in date order */
export async function upcomingWeeks(supabase: Supabase): Promise<CalendarWeek[]> {
  const year = rotationYear(today())
  const weeks = rows(
    await supabase
      .from('week_allocation')
      .select('*, y:year_id!inner(year)')
      .in('y.year', [year, year + 1])
      .gte('week_end', today())
      .order('week_start'),
  )
  return weeks.map(({ y, ...w }) => ({ ...w, year: (y as unknown as { year: number }).year }))
}

/** Days from today on that the household could request, grouped by week in date order */
export async function loadOpenDays(supabase: Supabase, householdId: string) {
  const [weeks, releases] = await Promise.all([
    upcomingWeeks(supabase),
    supabase
      .from('day_release')
      .select('week_allocation_id, date, status')
      .eq('status', 'released')
      .gte('date', today()),
  ])
  return openReleases({
    weeks,
    releases: rows(releases) as DayRelease[],
    householdId,
    today: today(),
  }).sort((a, b) => a.week.week_start.localeCompare(b.week.week_start))
}

/** When the household next has the house, whichever year that is in */
export async function loadNextStay(
  supabase: Supabase,
  householdId: string,
): Promise<NextStay | null> {
  const [weeks, releases] = await Promise.all([
    upcomingWeeks(supabase),
    supabase
      .from('day_release')
      .select('week_allocation_id, date, claimed_by_household_id')
      .gte('date', today()),
  ])
  return nextStay({ weeks, releases: rows(releases) as DayRelease[], householdId, today: today() })
}
