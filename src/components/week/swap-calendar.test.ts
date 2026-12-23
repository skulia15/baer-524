import { expect, it } from 'vitest'
import { toggleDay } from './swap-calendar'

it('adds and removes days within a week, and starts over in another week', () => {
  const one = toggleDay({ week: '', days: [] }, 'w10', '2026-03-05')
  const two = toggleDay(one, 'w10', '2026-03-06')
  expect(two).toEqual({ week: 'w10', days: ['2026-03-05', '2026-03-06'] })
  expect(toggleDay(two, 'w10', '2026-03-05').days).toEqual(['2026-03-06'])
  expect(toggleDay(two, 'w11', '2026-03-12')).toEqual({ week: 'w11', days: ['2026-03-12'] })
})
