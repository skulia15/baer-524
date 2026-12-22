import type { CalendarWeek } from '@/lib/calendar'
import { weekDates } from '@/lib/dates'
import type { DayRelease } from '@/types/db'

export interface NextStay {
  start: string
  end: string
  /** Days until it starts; 0 when the household has the house today */
  daysUntil: number
  /** The week it starts in */
  week: { year: number; week_number: number }
}

/**
 * The first unbroken stretch of days from `today` on that the household has the house:
 * its own weeks minus days it freed or gave away, plus days it got from others.
 * `weeks` must be in date order. Shared weeks belong to everyone and don't count.
 */
export function nextStay({
  weeks,
  releases,
  householdId,
  today,
}: {
  weeks: CalendarWeek[]
  releases: Pick<DayRelease, 'week_allocation_id' | 'date' | 'claimed_by_household_id'>[]
  householdId: string
  today: string
}): NextStay | null {
  const releaseOf = new Map(releases.map((r) => [`${r.week_allocation_id}:${r.date}`, r]))
  const days = weeks
    .filter((week) => week.type === 'household')
    .flatMap((week) => weekDates(week.week_start).map((date) => ({ date, week })))
    .filter(({ date, week }) => {
      const release = releaseOf.get(`${week.id}:${date}`)
      const holder = release ? release.claimed_by_household_id : week.household_id
      return date >= today && holder === householdId
    })

  const first = days[0]
  if (!first) return null
  const daysFromStart = (date: string) => (Date.parse(date) - Date.parse(first.date)) / 86400000
  const last = days.findLast(({ date }, i) => daysFromStart(date) === i) ?? first
  return {
    start: first.date,
    end: last.date,
    daysUntil: (Date.parse(first.date) - Date.parse(today)) / 86400000,
    week: { year: first.week.year, week_number: first.week.week_number },
  }
}
