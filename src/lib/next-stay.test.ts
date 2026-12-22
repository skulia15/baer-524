import type { CalendarWeek } from '@/lib/calendar'
import { expect, it } from 'vitest'
import { nextStay } from './next-stay'

const week = (
  id: string,
  year: number,
  week_number: number,
  week_start: string,
  household_id: string | null,
  type: CalendarWeek['type'] = 'household',
) => ({ id, year, week_number, week_start, household_id, type }) as CalendarWeek

const weeks = [
  week('w52', 2026, 52, '2026-12-24', 'B'),
  week('w53', 2026, 53, '2026-12-31', 'A'),
  week('w1', 2027, 1, '2027-01-07', 'C'),
]
const release = (week_allocation_id: string, date: string, claimed: string | null = null) => ({
  week_allocation_id,
  date,
  claimed_by_household_id: claimed,
})
const stay = (today: string, releases: ReturnType<typeof release>[] = [], householdId = 'A') =>
  nextStay({ weeks, releases, householdId, today })

it('finds the next week across New Year', () => {
  expect(stay('2026-12-22')).toEqual({
    start: '2026-12-31',
    end: '2027-01-06',
    daysUntil: 9,
    week: { year: 2026, week_number: 53 },
  })
})

it('says the household is there now, to the end of its week', () => {
  expect(stay('2027-01-02')).toMatchObject({ daysUntil: 0, end: '2027-01-06' })
})

it('leaves out days that were freed or given away', () => {
  expect(
    stay('2026-12-22', [release('w53', '2026-12-31'), release('w53', '2027-01-04', 'B')]),
  ).toMatchObject({ start: '2027-01-01', end: '2027-01-03' })
})

it('joins days received from another household to the week next to them', () => {
  expect(stay('2026-12-22', [release('w52', '2026-12-30', 'A')])).toMatchObject({
    start: '2026-12-30',
    end: '2027-01-06',
    week: { week_number: 52 },
  })
})

it('ignores shared weeks, and is null when nothing is left', () => {
  const shared = [week('s', 2027, 21, '2027-05-27', 'A', 'shared_spring')]
  expect(
    nextStay({ weeks: shared, releases: [], householdId: 'A', today: '2027-01-01' }),
  ).toBeNull()
  expect(stay('2027-01-07')).toBeNull()
})
