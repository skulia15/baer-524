import { type CalendarWeek, SHARED_WEEK_NAMES, isMonthOver, swappedFrom } from '@/lib/calendar'
import { FREE_CLASS, getHouseholdStyle, getHouseholdTint } from '@/lib/colors'
import { weekHref } from '@/lib/rotation-year'
import type { Household } from '@/types/db'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { CalendarData } from './calendar-view'

const DAY_NAMES = [
  'mánudagur',
  'þriðjudagur',
  'miðvikudagur',
  'fimmtudagur',
  'föstudagur',
  'laugardagur',
  'sunnudagur',
]
const MONTH_NAMES = [
  'janúar',
  'febrúar',
  'mars',
  'apríl',
  'maí',
  'júní',
  'júlí',
  'ágúst',
  'september',
  'október',
  'nóvember',
  'desember',
]

const SHARED_COLOR = '#9ca3af'

interface Props extends CalendarData {
  month: number // 1-indexed
  /** Holiday names by 'yyyy-MM-dd' */
  holidays: Map<string, string>
}

interface Day {
  day: number
  date: string
  week: CalendarWeek | undefined
  owner: Household | undefined
  /** Household that got the day from its owner */
  takenBy: Household | undefined
  isFree: boolean
  isPast: boolean
  isSwapped: boolean
}

/** Neighbouring days with the same key are drawn as one bar */
const barKey = ({ week, owner, takenBy, isFree, isPast, isSwapped }: Day) =>
  week && [SHARED_WEEK_NAMES[week.type] ?? (takenBy ?? owner)?.id, isFree, isPast, isSwapped].join()

export function MonthGrid({
  year,
  month,
  weeks,
  releases,
  households,
  currentHouseholdId,
  holidays,
  today,
  approvedSwaps,
  filter,
}: Props) {
  const daysInMonth = new Date(year, month, 0).getDate()
  const startOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7 // Monday = 0
  const householdMap = new Map(households.map((h) => [h.id, h]))
  const releaseByDate = new Map(releases.map((r) => [r.date, r]))
  const columnOf = (day: number) => (startOffset + day - 1) % 7

  const getDayInfo = (day: number): Day => {
    // Date.UTC carries days 0 and 32 over to the months next to this one
    const date = new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10)
    const week = weeks.find((w) => w.week_start <= date && date <= w.week_end)
    const release = releaseByDate.get(date)
    return {
      day,
      date,
      week,
      owner: householdMap.get(week?.household_id ?? ''),
      takenBy: householdMap.get(release?.claimed_by_household_id ?? ''),
      isFree: release?.status === 'released' && date >= today,
      isPast: date < today,
      isSwapped: !!week && swappedFrom(week, approvedSwaps) !== null,
    }
  }
  // One day extra on each side, to see whether a bar carries on into the next month
  const days = Array.from({ length: daysInMonth + 2 }, (_, i) => getDayInfo(i))
  const keys = days.map(barKey)

  const monthHolidays = days.slice(1, -1).flatMap(({ day, date }) => {
    const name = holidays.get(date)
    return name ? [{ day, name }] : []
  })

  const cells = days.slice(1, -1).map((info) => {
    const { day, date } = info
    const column = columnOf(day)
    const isStart = keys[day] !== keys[day - 1]

    // A bar is drawn once per row, from its first cell there and over the ones after it
    let span = 0
    if (isStart || column === 0 || day === 1) {
      span = 1
      while (column + span < 7 && day + span <= daysInMonth && keys[day + span] === keys[day]) {
        span++
      }
    }

    return (
      <DayCell
        key={date}
        {...info}
        dayName={`${DAY_NAMES[column]} ${day}. ${MONTH_NAMES[month - 1]}`}
        column={column}
        currentHouseholdId={currentHouseholdId}
        holiday={holidays.get(date)}
        isToday={date === today}
        isStart={isStart}
        isEnd={keys[day] !== keys[day + span]}
        span={span}
        filter={filter}
      />
    )
  })

  return (
    <section
      data-this-month={today.startsWith(days[1].date.slice(0, 7)) || undefined}
      // Months that are over only show on wide screens, which have room for the whole year
      className={`mb-6 min-w-0 scroll-mt-14 ${isMonthOver(year, month, today) ? 'hidden xl:block' : ''}`}
    >
      {/* Sticks below the calendar's own 56px header */}
      <div className="sticky top-14 z-10 bg-white">
        <h2 className="px-1 pt-1 text-base font-semibold capitalize text-stone-800">
          {MONTH_NAMES[month - 1]}
        </h2>
        <div className="grid grid-cols-7" aria-hidden="true">
          {DAY_NAMES.map((d) => (
            <div key={d} className="py-1 text-center text-xs font-medium capitalize text-stone-600">
              {d.slice(0, 3)}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-7">{cells}</div>
      {monthHolidays.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 px-1 text-sm text-stone-700">
          {monthHolidays.map(({ day, name }) => (
            <li key={day}>
              <span className="font-semibold text-red-700">{day}.</span> {name}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

interface DayCellProps extends Day {
  dayName: string
  /** 0 is Monday */
  column: number
  currentHouseholdId: string
  holiday: string | undefined
  isToday: boolean
  /** Whether the bar begins here, and ends within its span, rather than in another row */
  isStart: boolean
  isEnd: boolean
  /** Cells the bar covers, starting here; 0 when it starts in an earlier cell */
  span: number
  filter: string | null
}

function DayCell({
  day,
  dayName,
  column,
  week,
  owner,
  takenBy,
  isFree,
  isPast,
  isSwapped,
  currentHouseholdId,
  holiday,
  isToday,
  isStart,
  isEnd,
  span,
  filter,
}: DayCellProps) {
  const sharedName = week && SHARED_WEEK_NAMES[week.type]
  const holder = takenBy ?? owner
  const isOwn = !!holder && !sharedName && holder.id === currentHouseholdId
  const color = holder?.color ?? SHARED_COLOR

  let bar: CSSProperties = { color: isPast ? '#57534e' : '#1c1917' }
  if (sharedName) {
    bar.backgroundImage = `repeating-linear-gradient(-45deg, ${getHouseholdTint(color, 0.3)} 0 4px, ${getHouseholdTint(color, 0.1)} 4px 8px)`
  } else if (isFree) {
    bar = {}
  } else if (isOwn && !isPast) {
    // Own days are solid and the others pale, so they stand out without colour
    bar = getHouseholdStyle(color)
  } else {
    bar.backgroundColor = getHouseholdTint(color, isPast ? 0.1 : 0.2)
    if (isStart) bar.boxShadow = `inset 4px 0 ${isPast ? getHouseholdTint(color, 0.4) : color}`
  }

  let name = sharedName ?? holder?.name
  if (isFree) name = span > 1 ? `Laust · ${name}` : 'Laust'

  const isDimmed = filter !== null && (!!sharedName || isFree || holder?.id !== filter)

  const content = (
    <>
      <span
        className={`mt-1 flex h-7 w-7 items-center justify-center self-center rounded-full text-sm ${
          isPast ? 'font-normal' : 'font-semibold'
        } ${
          isToday
            ? 'bg-stone-900 text-white'
            : holiday
              ? 'text-red-700 underline underline-offset-4'
              : isPast
                ? 'text-stone-600'
                : 'text-stone-900'
        }`}
      >
        {day}
      </span>
      {week && span > 0 && (
        // Taps go through to the day underneath, which can be in a later week than this one
        <span
          className={`pointer-events-none absolute left-0 top-9 z-[1] h-6 ${isStart ? 'pl-0.5' : ''} ${
            isEnd ? 'pr-0.5' : ''
          } ${isDimmed ? 'opacity-25' : ''}`}
          style={{ width: `${span * 100}%` }}
        >
          <span
            className={`block h-full font-semibold ${
              span === 1
                ? 'overflow-hidden whitespace-nowrap pl-1.5 text-[11px] tracking-tighter'
                : 'truncate pl-2.5 pr-1 text-xs max-[389px]:pl-1.5 max-[389px]:text-[11px]'
            } ${isStart ? 'rounded-l-md' : ''} ${isEnd ? 'rounded-r-md' : ''} ${
              isFree
                ? `leading-[22px] ${FREE_CLASS} ${isStart ? '' : 'border-l-0'} ${isEnd ? '' : 'border-r-0'}`
                : 'leading-6'
            }`}
            style={bar}
          >
            {name}
            {isSwapped && ' ↔'}
          </span>
        </span>
      )}
    </>
  )

  const className =
    'relative flex min-h-[66px] flex-col border-t border-stone-200 hover:bg-stone-100'
  const style: CSSProperties = { gridColumnStart: column + 1 }
  if (!week) {
    return (
      <div className={className} style={style}>
        {content}
      </div>
    )
  }

  const spoken = [
    dayName,
    isToday && 'í dag',
    owner?.name,
    owner?.id === currentHouseholdId && 'þín vika',
    sharedName && `sameiginleg vika, ${sharedName}`,
    takenBy && `frátekið, ${takenBy.name}`,
    isFree && 'laust',
    isPast && 'liðinn',
    holiday,
  ]
  return (
    <Link
      href={weekHref(week.year, week.week_number)}
      aria-label={spoken.filter(Boolean).join(', ')}
      aria-current={isToday ? 'date' : undefined}
      className={className}
      style={style}
    >
      {content}
    </Link>
  )
}
