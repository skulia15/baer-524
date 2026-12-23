import { CalendarView } from '@/components/calendar/calendar-view'
import { VIEW_COOKIE, parseViewMode } from '@/components/calendar/view-mode'
import { isAdmin } from '@/lib/admin'
import {
  type ApprovedSwap,
  type CalendarWeek,
  type Plan,
  calendarYear,
  lastMonth,
} from '@/lib/calendar'
import { today } from '@/lib/dates'
import { loadNextStay, loadOpenDays } from '@/lib/open-days'
import { loadPending } from '@/lib/pending'
import { rows } from '@/lib/query'
import { requireMember } from '@/lib/session'
import type { DayRelease, Household } from '@/types/db'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Dagatal' }

export default async function DagatalPage({
  searchParams,
}: { searchParams: Promise<{ ar?: string }> }) {
  const { supabase, user, profile } = await requireMember()
  const year = calendarYear((await searchParams).ar)

  // By date rather than rotation year: the first days of January usually belong to the
  // last week of the year before.
  const inYear = {
    from: `${year}-01-01`,
    // Day 0 of a month is the last day of the one before
    to: new Date(Date.UTC(year, lastMonth(year, today()), 0)).toISOString().slice(0, 10),
  }
  const [
    yearResult,
    weekResult,
    householdResult,
    swapResult,
    pending,
    openDays,
    stay,
    cookieStore,
  ] = await Promise.all([
    supabase.from('year').select('id, rotation_order').eq('year', year).maybeSingle(),
    supabase
      .from('week_allocation')
      .select('*, y:year_id(year)')
      .gte('week_end', inYear.from)
      .lte('week_start', inYear.to)
      .order('week_start'),
    supabase.from('household').select('*').eq('house_id', profile.household.house_id),
    supabase
      .from('swap_proposal')
      .select('allocation_a_id, allocation_b_id, household_a_id, household_b_id')
      .eq('status', 'approved')
      .order('resolved_at'),
    profile.role === 'head' ? loadPending(supabase, profile.household_id) : null,
    loadOpenDays(supabase, profile.household_id),
    loadNextStay(supabase, profile.household_id),
    cookies(),
  ])
  if (yearResult.error) throw new Error(`Could not load year: ${yearResult.error.message}`)
  const weeks: CalendarWeek[] = rows(weekResult).map(({ y, ...w }) => ({ ...w, year: y.year }))
  const lastDay = weeks.at(-1)?.week_end ?? inYear.to
  const [releaseResult, planResult] = await Promise.all([
    supabase.from('day_release').select('*').gte('date', inYear.from).lte('date', lastDay),
    supabase
      .from('day_plan')
      .select('week_allocation_id, date, household_id')
      .gte('date', today())
      .lte('date', lastDay),
  ])
  const releases = rows(releaseResult) as DayRelease[]

  const order: string[] = yearResult.data?.rotation_order ?? []
  const households = (rows(householdResult) as Household[]).sort(
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
  )

  return (
    <CalendarView
      weeks={weeks}
      releases={releases}
      plans={rows(planResult) as Plan[]}
      households={households}
      currentHouseholdId={profile.household_id}
      year={year}
      today={today()}
      approvedSwaps={rows(swapResult) as ApprovedSwap[]}
      serverViewMode={parseViewMode(cookieStore.get(VIEW_COOKIE)?.value)}
      pendingCount={pending?.awaitingUs.length ?? 0}
      openDayCount={openDays.reduce((n, w) => n + w.dates.length, 0)}
      nextStay={stay}
      notice={
        !yearResult.data && (
          <div className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-700">
            Dagatal {year} hefur ekki verið sett upp.
            {isAdmin(user) && (
              <Link
                href={`/stillingar/uppsetning?ar=${year}`}
                className="flex min-h-11 items-center font-medium text-green-700"
              >
                Setja upp
              </Link>
            )}
          </div>
        )
      }
    />
  )
}
