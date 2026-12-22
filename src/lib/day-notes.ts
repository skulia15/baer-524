import type { DayRelease } from '@/types/db'

/** Why a day can't be picked, by 'yyyy-MM-dd'. Days without a note are selectable. */
export type DayNotes = Record<string, string>

type Release = Pick<DayRelease, 'date' | 'status'>

/** Notes for past days and days that belong to another household */
export function unavailableDays(days: string[], releases: Release[], today: string): DayNotes {
  const claimed = new Set(releases.filter((r) => r.status === 'claimed').map((r) => r.date))
  const notes: DayNotes = {}
  for (const day of days) {
    if (day < today) notes[day] = 'Liðinn'
    else if (claimed.has(day)) notes[day] = 'Frátekinn'
  }
  return notes
}

/** Same, plus days that are already up for grabs */
export function unreleasableDays(days: string[], releases: Release[], today: string): DayNotes {
  const notes: DayNotes = {}
  for (const r of releases) if (r.status === 'released') notes[r.date] = 'Þegar laus'
  return { ...notes, ...unavailableDays(days, releases, today) }
}
