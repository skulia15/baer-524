import { type CalendarWeek, SHARED_WEEK_NAMES, swappedFrom } from '@/lib/calendar'
import { getHouseholdStyle } from '@/lib/colors'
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
}: Props) {
  const daysInMonth = new Date(year, month, 0).getDate()
  const startOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7 // Monday = 0
  const trailing = (7 - ((startOffset + daysInMonth) % 7)) % 7
  const householdMap = new Map(households.map((h) => [h.id, h]))
  const releaseByDate = new Map(releases.map((r) => [r.date, r]))
  const dateOf = (day: number) =>
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const monthHolidays = Array.from({ length: daysInMonth }, (_, i) => i + 1).flatMap((day) => {
    const name = holidays.get(dateOf(day))
    return name ? [{ day, name }] : []
  })

  const cells = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1
    const date = dateOf(day)
    const column = (startOffset + i) % 7
    const week = weeks.find((w) => w.week_start <= date && date <= w.week_end)
    const release = releaseByDate.get(date)

    // The name is written once per stretch of days, over as many cells as it covers
    const startsLabel = week && (date === week.week_start || column === 0 || day === 1)
    const weekDaysLeft = 7 - ((column + 4) % 7) // weeks run Thursday to Wednesday
    const labelSpan = startsLabel ? Math.min(weekDaysLeft, 7 - column, daysInMonth - i) : 0

    return (
      <DayCell
        key={date}
        day={day}
        date={date}
        dayName={`${DAY_NAMES[column]} ${day}. ${MONTH_NAMES[month - 1]}`}
        week={week}
        owner={householdMap.get(week?.household_id ?? '')}
        takenBy={householdMap.get(release?.claimed_by_household_id ?? '')}
        isFree={release?.status === 'released' && date >= today}
        currentHouseholdId={currentHouseholdId}
        isSwapped={!!week && swappedFrom(week, approvedSwaps) !== null}
        holiday={holidays.get(date)}
        today={today}
        labelSpan={labelSpan}
      />
    )
  })

  return (
    <section className="mb-6">
      <h2 className="mb-1 px-1 text-base font-semibold capitalize text-stone-800">
        {MONTH_NAMES[month - 1]}
      </h2>
      <div className="grid grid-cols-7" aria-hidden="true">
        {DAY_NAMES.map((d) => (
          <div key={d} className="py-1 text-center text-xs font-medium capitalize text-stone-600">
            {d.slice(0, 3)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200">
        {startOffset > 0 && (
          <div className="bg-white" style={{ gridColumn: `span ${startOffset}` }} />
        )}
        {cells}
        {trailing > 0 && <div className="bg-white" style={{ gridColumn: `span ${trailing}` }} />}
      </div>
      {monthHolidays.length > 0 && (
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 px-1 text-sm text-stone-700">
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

function rgba(hex: string, alpha: number): string {
  const n = Number.parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`
}

interface DayCellProps {
  day: number
  date: string
  dayName: string
  week: CalendarWeek | undefined
  owner: Household | undefined
  takenBy: Household | undefined
  isFree: boolean
  currentHouseholdId: string
  isSwapped: boolean
  holiday: string | undefined
  today: string
  /** Cells the owner's name may cover, starting here; 0 when it is written elsewhere */
  labelSpan: number
}

function DayCell({
  day,
  date,
  dayName,
  week,
  owner,
  takenBy,
  isFree,
  currentHouseholdId,
  isSwapped,
  holiday,
  today,
  labelSpan,
}: DayCellProps) {
  const isPast = date < today
  const isOwn = !!owner && owner.id === currentHouseholdId
  const sharedName = week && SHARED_WEEK_NAMES[week.type]
  const color = owner?.color ?? SHARED_COLOR
  const name = sharedName ?? owner?.name

  const style: CSSProperties = {}
  if (week && !isPast) {
    style.backgroundColor = '#ffffff'
    style.backgroundImage = sharedName
      ? `repeating-linear-gradient(-45deg, ${rgba(color, 0.22)} 0 4px, ${rgba(color, 0.05)} 4px 8px)`
      : `linear-gradient(${rgba(takenBy?.color ?? color, 0.18)} 0 0)`
  }

  const content = (
    <>
      {week && <span className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: color }} />}
      <span
        className={`mt-1 flex h-6 w-6 items-center justify-center self-center rounded-full text-sm font-semibold ${
          date === today ? 'bg-stone-900 text-white' : holiday ? 'text-red-700' : 'text-stone-900'
        } ${isPast && !holiday ? 'font-normal' : ''}`}
      >
        {day}
      </span>
      {holiday && <span className="absolute right-1 top-2 h-1.5 w-1.5 rounded-full bg-red-700" />}
      {/* Own weeks get a solid bar under the name, so they stand out without colour */}
      {isOwn && (
        <span
          className={`absolute inset-x-0 top-7 h-4 ${isPast ? 'bg-stone-200' : ''}`}
          style={isPast ? undefined : { backgroundColor: color }}
        />
      )}
      {labelSpan > 0 && name && (
        <span
          className="absolute left-0 top-7 z-10 h-4 truncate px-0.5 text-[11px] font-semibold leading-4 text-stone-900 max-[359px]:px-0 max-[359px]:text-[10px] max-[359px]:tracking-tighter"
          style={{
            width: `${labelSpan * 100}%`,
            color: isOwn && !isPast ? getHouseholdStyle(color).color : undefined,
          }}
        >
          {name}
          {isSwapped && ' ↔'}
        </span>
      )}
      {isFree && (
        <span className="absolute inset-x-0.5 bottom-1 rounded bg-white text-center text-[11px] font-semibold leading-4 text-green-800 ring-1 ring-green-700">
          laust
        </span>
      )}
      {takenBy && (
        <span
          className="absolute inset-x-0.5 bottom-1 truncate rounded px-0.5 text-center text-[11px] font-semibold leading-4"
          style={getHouseholdStyle(takenBy.color)}
        >
          {takenBy.name}
        </span>
      )}
    </>
  )

  const className = `relative flex min-h-[68px] flex-col ${isPast ? 'bg-stone-50' : 'bg-white'}`
  if (!week) return <div className={className}>{content}</div>

  const spoken = [
    dayName,
    date === today && 'í dag',
    owner?.name,
    isOwn && 'þín vika',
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
      aria-current={date === today ? 'date' : undefined}
      className={className}
      style={style}
    >
      {content}
    </Link>
  )
}
