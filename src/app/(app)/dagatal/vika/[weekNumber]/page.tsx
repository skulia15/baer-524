import { type SentItem, WeekDetailView } from '@/components/week/week-detail-view'
import { WeekSwipeWrapper } from '@/components/week/week-swipe-wrapper'
import { formatWeekRange, today, weekDates } from '@/lib/dates'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { type WeekPageProps, loadWeek } from '@/lib/week-page'
import type { DayPlan, DayRelease, Household, Request, SwapProposal } from '@/types/db'
import { addDays, format, parseISO } from 'date-fns'

export const generateMetadata = async ({ params }: WeekPageProps) => ({
  title: `Vika ${(await params).weekNumber}`,
})

const shiftDay = (date: string, days: number) => format(addDays(parseISO(date), days), 'yyyy-MM-dd')

export default async function WeekPage(props: WeekPageProps) {
  const { supabase, user, profile, week, isOwn, canRelease } = await loadWeek(props)
  const days = weekDates(week.week_start)

  const [releaseResult, planResult, swapResult, requestResult, householdResult, nearbyResult] =
    await Promise.all([
      supabase.from('day_release').select('*').eq('week_allocation_id', week.id),
      supabase.from('day_plan').select('*').eq('week_allocation_id', week.id),
      supabase
        .from('swap_proposal')
        .select('*')
        .in('status', ['approved', 'pending_own_head', 'pending_other_head'])
        .or(`allocation_a_id.eq.${week.id},allocation_b_id.eq.${week.id}`)
        .order('resolved_at'),
      supabase
        .from('request')
        .select('*')
        .eq('target_week_allocation_id', week.id)
        .in('status', ['pending_own_head', 'pending_releasing_head']),
      supabase.from('household').select('*'),
      // The weeks on either side, which may belong to another rotation year
      supabase
        .from('week_allocation')
        .select('week_number, week_start, week_end, year:year_id(year)')
        .gte('week_end', shiftDay(week.week_start, -1))
        .lte('week_start', shiftDay(week.week_end, 1))
        .order('week_start'),
    ])
  const releases = rows(releaseResult) as DayRelease[]
  const swaps = rows(swapResult) as SwapProposal[]
  const requests = rows(requestResult) as Request[]
  const households = new Map((rows(householdResult) as Household[]).map((h) => [h.id, h]))

  // Who had each day before, and who has it now
  const dayTransfers: Record<string, { from: Household; to: Household; type: 'swap' | 'request' }> =
    {}
  const transfer = (day: string, fromId: string, toId: string, type: 'swap' | 'request') => {
    const from = households.get(fromId)
    const to = households.get(toId)
    if (from && to) dayTransfers[day] = { from, to, type }
  }
  for (const s of swaps.filter((s) => s.status === 'approved')) {
    if (s.allocation_a_id === week.id) {
      for (const d of s.days_a) transfer(d, s.household_a_id, s.household_b_id, 'swap')
    } else {
      for (const d of s.days_b) transfer(d, s.household_b_id, s.household_a_id, 'swap')
    }
  }
  for (const r of releases) {
    if (!r.claimed_by_household_id || !week.household_id) continue
    // Partial swaps are stored as claimed releases too — keep the 'swap' label
    if (dayTransfers[r.date]?.to.id === r.claimed_by_household_id) continue
    transfer(r.date, week.household_id, r.claimed_by_household_id, 'request')
  }

  // What our family has already asked for in this week
  const answeredBy = (status: string, householdId: string | null) =>
    status === 'pending_own_head' ? null : (households.get(householdId ?? '')?.name ?? null)
  const sent: SentItem[] = [
    ...requests
      .filter((r) => r.requesting_household_id === profile.household_id)
      .map((r) => ({
        href: `/tilkynningar/beidni/${r.id}`,
        type: 'request' as const,
        byMe: r.created_by === user.id,
        days: r.requested_days,
        answers: answeredBy(r.status, week.household_id),
      })),
    ...swaps
      .filter((s) => s.status !== 'approved' && s.household_a_id === profile.household_id)
      .map((s) => ({
        href: `/tilkynningar/skipti/${s.id}`,
        type: 'swap' as const,
        byMe: s.created_by === user.id,
        days: s.allocation_a_id === week.id ? s.days_a : s.days_b,
        answers: answeredBy(s.status, s.household_b_id),
      })),
  ]

  const requestedBy: Record<string, string> = {}
  for (const r of requests) {
    for (const d of r.requested_days) {
      requestedBy[d] = households.get(r.requesting_household_id)?.name ?? ''
    }
  }

  const nearby = rows(nearbyResult).map((w) => ({
    start: w.week_start as string,
    href: weekHref((w.year as unknown as { year: number }).year, w.week_number),
    label: `Vika ${w.week_number}, ${formatWeekRange(w.week_start, w.week_end)}`,
  }))
  const prev = nearby.find((w) => w.start < week.week_start) ?? null
  const next = nearby.find((w) => w.start > week.week_start) ?? null

  return (
    <WeekSwipeWrapper prevHref={prev?.href ?? null} nextHref={next?.href ?? null}>
      <WeekDetailView
        week={week}
        days={days}
        today={today()}
        releases={releases}
        plans={rows(planResult) as DayPlan[]}
        householdId={profile.household_id}
        isOwn={isOwn}
        canRelease={canRelease}
        prev={prev}
        next={next}
        dayTransfers={dayTransfers}
        households={households}
        sent={sent}
        requestedBy={requestedBy}
      />
    </WeekSwipeWrapper>
  )
}
