import { today } from '@/lib/dates'
import type { DayPlan, DayRelease, SwapProposal, WeekAllocation } from '@/types/db'

/** A week with its own rotation year, which its link needs */
export type CalendarWeek = WeekAllocation & { year: number }

export type ApprovedSwap = Pick<
  SwapProposal,
  'allocation_a_id' | 'allocation_b_id' | 'household_a_id' | 'household_b_id'
>

export type Plan = Pick<DayPlan, 'week_allocation_id' | 'date' | 'household_id'>

/**
 * Calendar year to show for an `?ar=` param. Defaults to the year today is in, which in
 * early January differs from the rotation year that owns those days.
 */
export function calendarYear(ar: string | null | undefined, date = today()): number {
  return Number(ar && /^\d{4}$/.test(ar) ? ar : date.slice(0, 4))
}

/** Months after December that the current year's calendar carries on into */
const MONTHS_AHEAD = 2

/**
 * Last month to show, counted from January of `year`, so 13 is the January after. Late in
 * the current year the calendar carries on, or hardly anything would be left of it.
 */
export function lastMonth(year: number, date: string): number {
  if (Number(date.slice(0, 4)) !== year) return 12
  return Math.max(12, Number(date.slice(5, 7)) + MONTHS_AHEAD)
}

/** Days from `today` on that the week's own household has said it will use */
export function confirmedDays(
  week: WeekAllocation,
  plans: Plan[],
  releases: Pick<DayRelease, 'week_allocation_id' | 'date'>[],
  today: string,
): string[] {
  if (week.type !== 'household') return []
  const released = releases.filter((r) => r.week_allocation_id === week.id).map((r) => r.date)
  return plans
    .filter((p) => p.week_allocation_id === week.id && p.household_id === week.household_id)
    .map((p) => p.date)
    .filter((date) => date >= today && !released.includes(date))
}

/** Whether `month` (1–12) is over in the current year. Months of other years never count. */
export function isMonthOver(year: number, month: number, date: string): boolean {
  return Number(date.slice(0, 4)) === year && month < Number(date.slice(5, 7))
}

/**
 * Household that swapped this whole week away to its current owner. Partial swaps don't
 * move the week, so they never match. `swaps` must be in the order they were approved.
 */
export function swappedFrom(week: WeekAllocation, swaps: ApprovedSwap[]): string | null {
  const swap = swaps.findLast(
    (s) =>
      (s.allocation_a_id === week.id && s.household_b_id === week.household_id) ||
      (s.allocation_b_id === week.id && s.household_a_id === week.household_id),
  )
  if (!swap) return null
  return swap.allocation_a_id === week.id ? swap.household_a_id : swap.household_b_id
}

export const SHARED_WEEK_NAMES: Record<string, string> = {
  shared_verslunarmannahelgi: 'Versló',
  shared_spring: 'Vinnuvika',
}
