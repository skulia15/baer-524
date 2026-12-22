import type { WeekAllocation } from '@/types/db'
import { describe, expect, it } from 'vitest'
import { calendarYear, swappedFrom, visibleMonths } from './calendar'

describe('calendarYear', () => {
  it('opens the year today is in, even while the last rotation year is running', () => {
    expect(calendarYear(undefined, '2027-01-02')).toBe(2027)
    expect(calendarYear('2026', '2027-01-02')).toBe(2026)
    expect(calendarYear('x', '2026-12-22')).toBe(2026)
  })
})

describe('visibleMonths', () => {
  it('skips months that are over in the current year only', () => {
    expect(visibleMonths(2026, '2026-12-22')).toEqual([12])
    expect(visibleMonths(2027, '2027-01-02')).toHaveLength(12)
    expect(visibleMonths(2027, '2026-12-22')).toHaveLength(12)
    expect(visibleMonths(2026, '2027-01-02')).toHaveLength(12)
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
