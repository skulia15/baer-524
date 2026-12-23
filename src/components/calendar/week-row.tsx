import { plural } from '@/lib/booking-text'
import { type CalendarWeek, SHARED_WEEK_NAMES } from '@/lib/calendar'
import {
  FREE_CLASS,
  getHouseholdFadedStyle,
  getHouseholdSharedStyle,
  getHouseholdStyle,
} from '@/lib/colors'
import { formatWeekRange, weekDates } from '@/lib/dates'
import { weekHref } from '@/lib/rotation-year'
import type { DayRelease, Household } from '@/types/db'
import Link from 'next/link'
import type { CSSProperties } from 'react'

interface WeekRowProps {
  week: CalendarWeek
  household: Household | null
  releases: DayRelease[]
  /** Number of coming days the household has confirmed */
  confirmed: number
  isOwn: boolean
  today: string
  swappedFrom: Household | null
  households: Map<string, Household>
}

const DARK_TEXT = '#1c1917'

export function WeekRow({
  week,
  household,
  releases,
  confirmed,
  isOwn,
  today,
  swappedFrom,
  households,
}: WeekRowProps) {
  const isShared = week.type !== 'household'
  const free = releases.filter((r) => r.status === 'released' && r.date >= today)
  const taken = releases.filter((r) => r.status === 'claimed')
  const takenBy = [...new Set(taken.map((r) => r.claimed_by_household_id))]
  const takenByName = takenBy.length === 1 ? households.get(takenBy[0] ?? '')?.name : undefined

  const undecided =
    weekDates(week.week_start).filter((d) => d >= today).length - free.length - confirmed

  const badges: { text: string; className: string }[] = []
  if (!isShared && free.length > 0) {
    badges.push({
      text: free.length === 7 ? 'Laust' : plural(free.length, 'laus dagur', 'lausir dagar'),
      className: FREE_CLASS,
    })
  }
  if (!isShared && taken.length > 0) {
    const what =
      taken.length === 7 ? 'Frátekið' : plural(taken.length, 'frátekinn dagur', 'fráteknir dagar')
    badges.push({
      text: takenByName ? `${what} – ${takenByName}` : what,
      className: 'bg-white/90 text-stone-900',
    })
  }

  if (confirmed > 0) {
    // Days that others have taken are not the household's to confirm
    const all = undecided <= taken.filter((r) => r.date >= today).length
    badges.push({
      text: `✓ ${all ? 'Staðfest' : plural(confirmed, 'dagur staðfestur', 'dagar staðfestir')}`,
      className: 'bg-white/90 text-green-800',
    })
  }

  const color = household?.color ?? '#9ca3af'
  let style: CSSProperties = getHouseholdStyle(color)
  if (isShared) style = getHouseholdSharedStyle(color)
  else if (free.length > 0) style = { ...getHouseholdFadedStyle(color), color: DARK_TEXT }

  return (
    <Link
      href={weekHref(week.year, week.week_number)}
      className={`mb-1 flex min-h-12 items-center justify-between gap-2 rounded-lg px-3 py-2 ${
        week.week_start <= today && today <= week.week_end
          ? 'ring-2 ring-stone-800 ring-offset-1'
          : ''
      }`}
      style={style}
    >
      <span>
        <span className="block text-sm font-semibold">
          {[
            household?.name ?? (isShared ? null : '—'),
            isShared && SHARED_WEEK_NAMES[week.type],
            isOwn && 'þín vika',
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <span className="block text-xs">
          V.{week.week_number} · {formatWeekRange(week.week_start, week.week_end)}
        </span>
        {swappedFrom && <span className="block text-xs">↔ Skipti frá: {swappedFrom.name}</span>}
      </span>
      {badges.length > 0 && (
        <span className="flex flex-col items-end gap-1 text-xs font-semibold">
          {badges.map((b) => (
            <span key={b.text} className={`rounded-md px-1.5 py-0.5 text-right ${b.className}`}>
              {b.text}
            </span>
          ))}
        </span>
      )}
    </Link>
  )
}
