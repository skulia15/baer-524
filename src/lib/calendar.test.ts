import type { WeekAllocation } from '@/types/db'
import { describe, expect, it } from 'vitest'
import { calendarYear, confirmedDays, isMonthOver, lastMonth, swappedFrom } from './calendar'

describe('calendarYear', () => {
  it('opens the year today is in, even while the last rotation year is running', () => {
    expect(calendarYear(undefined, '2027-01-02')).toBe(2027)
    expect(calendarYear('2026', '2027-01-02')).toBe(2026)
    expect(calendarYear('x', '2026-12-22')).toBe(2026)
  })
})

describe('isMonthOver', () => {
  it('is true for earlier months of the current year only', () => {
    expect(isMonthOver(2026, 11, '2026-12-22')).toBe(true)
    expect(isMonthOver(2026, 12, '2026-12-22')).toBe(false)
    expect(isMonthOver(2027, 1, '2026-12-22')).toBe(false)
    expect(isMonthOver(2026, 1, '2027-01-02')).toBe(false)
  })
})

describe('swappedFrom', () => {
  const swap = (aWeek: string, aOwner: string, bWeek: string, bOwner: string) => ({
    allocation_a_id: aWeek,
    household_a_id: aOwner,
    allocation_b_id: bWeek,
    household_b_id: bOwner,
  })
  const week = (id: string, household_id: string) => ({ id, household_id }) as WeekAllocation

  it('names the household the week came from, on either side of the swap', () => {
    const swaps = [swap('w1', 'A', 'w2', 'B')]
    expect(swappedFrom(week('w1', 'B'), swaps)).toBe('A')
    expect(swappedFrom(week('w2', 'A'), swaps)).toBe('B')
  })

  it('ignores partial swaps, which leave the owner unchanged', () => {
    expect(swappedFrom(week('w1', 'A'), [swap('w1', 'A', 'w2', 'B')])).toBeNull()
  })

  it('uses the latest swap when a week moved twice', () => {
    const swaps = [swap('w1', 'A', 'w2', 'B'), swap('w1', 'B', 'w3', 'C')]
    expect(swappedFrom(week('w1', 'C'), swaps)).toBe('B')
  })
})

describe('lastMonth', () => {
  it('carries on into the next year only late in the current one', () => {
    expect(lastMonth(2026, '2026-06-15')).toBe(12)
    expect(lastMonth(2026, '2026-12-23')).toBe(14)
    expect(lastMonth(2027, '2026-12-23')).toBe(12)
  })
})

describe('confirmedDays', () => {
  const week = {
    id: 'w',
    year_id: 'y',
    week_number: 10,
    week_start: '2026-03-05',
    week_end: '2026-03-11',
    type: 'household',
    household_id: 'A',
  } as const
  const plan = (date: string, household_id = 'A') => ({
    week_allocation_id: 'w',
    date,
    household_id,
  })

  it('leaves out past days, days given up since, and other households', () => {
    expect(
      confirmedDays(
        week,
        [plan('2026-03-05'), plan('2026-03-06'), plan('2026-03-07'), plan('2026-03-08', 'B')],
        [{ week_allocation_id: 'w', date: '2026-03-07' }],
        '2026-03-06',
      ),
    ).toEqual(['2026-03-06'])
  })
})
