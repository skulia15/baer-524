import { expect, it } from 'vitest'
import { unavailableDays, unreleasableDays } from './day-notes'

const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']
const releases = [
  { date: '2026-12-21', status: 'released' as const },
  { date: '2026-12-22', status: 'released' as const },
  { date: '2026-12-23', status: 'claimed' as const },
]

it('locks past and taken days, and for releasing also days that are already free', () => {
  expect(unavailableDays(days, releases, '2026-12-22')).toEqual({
    '2026-12-21': 'Liðinn',
    '2026-12-23': 'Frátekinn',
  })
  expect(unreleasableDays(days, releases, '2026-12-22')).toEqual({
    '2026-12-21': 'Liðinn',
    '2026-12-22': 'Þegar laus',
    '2026-12-23': 'Frátekinn',
  })
})
