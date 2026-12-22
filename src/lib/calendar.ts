import { today } from '@/lib/dates'
import type { SwapProposal, WeekAllocation } from '@/types/db'

/** A week with its own rotation year, which its link needs */
export type CalendarWeek = WeekAllocation & { year: number }

export type ApprovedSwap = Pick<
  SwapProposal,
  'allocation_a_id' | 'allocation_b_id' | 'household_a_id' | 'household_b_id'
>

/**
 * Calendar year to show for an `?ar=` param. Defaults to the year today is in, which in
 * early January differs from the rotation year that owns those days.
 */
export function calendarYear(ar: string | null | undefined, date = today()): number {
  return Number(ar && /^\d{4}$/.test(ar) ? ar : date.slice(0, 4))
}

/** Months (1–12) to show: the current year starts at this month, other years are whole */
export function visibleMonths(year: number, date: string): number[] {
  const first = Number(date.slice(0, 4)) === year ? Number(date.slice(5, 7)) : 1
  return Array.from({ length: 13 - first }, (_, i) => first + i)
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
