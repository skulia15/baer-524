'use client'

import { getHouseholdTint } from '@/lib/colors'
import { formatDay } from '@/lib/dates'
import type { DayNotes } from '@/lib/day-notes'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { useState } from 'react'

export type SwapWeek = {
  id: string
  /** "V.12 · fim 19. mar – mið 25. mar" */
  label: string
  owner: { name: string; color: string }
  days: string[]
  /** Days that can't be swapped */
  notes: DayNotes
}

export type SwapSide = { week: string; days: string[] }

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

/** Adds or removes a day. Swapped days must share a week, so one in another week starts over. */
export function toggleDay(value: SwapSide, week: string, day: string): SwapSide {
  if (value.week !== week) return { week, days: [day] }
  const has = value.days.includes(day)
  return { week, days: has ? value.days.filter((d) => d !== day) : [...value.days, day] }
}

interface SwapCalendarProps {
  id: string
  label: string
  weeks: SwapWeek[]
  value: SwapSide
  onChange: (value: SwapSide) => void
}

/** One month at a time, with the weeks that can be swapped in their family's colour */
export function SwapCalendar({ id, label, weeks, value, onChange }: SwapCalendarProps) {
  const selectable = (week: SwapWeek) => week.days.filter((d) => !week.notes[d])
  const selected = weeks.find((w) => w.id === value.week)

  // Only months with something to pick
  const months = [...new Set(weeks.flatMap(selectable).map((d) => d.slice(0, 7)))].sort()
  const [month, setMonth] = useState(selected ? selectable(selected)[0].slice(0, 7) : months[0])
  const index = months.indexOf(month)

  const [year, monthNumber] = month.split('-').map(Number)
  const startOffset = (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7 // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const weekByDay = new Map(weeks.flatMap((w) => w.days.map((d) => [d, w])))
  // Weeks of the month before the first and after the last day to pick are left out
  const rowOf = (dayNumber: number) => Math.floor((startOffset + dayNumber - 1) / 7)
  const rowsWithDays = weeks
    .flatMap(selectable)
    .filter((d) => d.startsWith(month))
    .map((d) => rowOf(Number(d.slice(8))))
  const shownDays = Array.from({ length: daysInMonth }, (_, i) => i + 1).filter(
    (d) => rowOf(d) >= Math.min(...rowsWithDays) && rowOf(d) <= Math.max(...rowsWithDays),
  )
  const allSelected = !!selected && selectable(selected).every((d) => value.days.includes(d))

  return (
    <section className="mb-6" aria-labelledby={id}>
      <div className="flex items-center justify-between">
        <h2 id={id} className="text-sm font-semibold text-stone-900">
          {label}
        </h2>
        <div className="-mr-2 flex items-center">
          <MonthButton
            label="Fyrri mánuður"
            Icon={ChevronLeft}
            disabled={index === 0}
            onClick={() => setMonth(months[index - 1])}
          />
          <span aria-live="polite" className="w-32 text-center text-sm font-medium text-stone-800">
            {MONTH_NAMES[monthNumber - 1]} {year}
          </span>
          <MonthButton
            label="Næsti mánuður"
            Icon={ChevronRight}
            disabled={index === months.length - 1}
            onClick={() => setMonth(months[index + 1])}
          />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {['mán', 'þri', 'mið', 'fim', 'fös', 'lau', 'sun'].map((d) => (
          <span key={d} aria-hidden="true" className="text-center text-xs text-stone-600">
            {d}
          </span>
        ))}
        {shownDays.map((dayNumber) => {
          const day = `${month}-${String(dayNumber).padStart(2, '0')}`
          const week = weekByDay.get(day)
          const column = (startOffset + dayNumber - 1) % 7
          const style = { gridColumnStart: column + 1 }
          const note = week?.notes[day]
          if (!week || note) {
            return (
              <span
                key={day}
                className={`flex h-12 justify-center pt-1.5 text-sm text-stone-500 ${note ? 'line-through' : ''}`}
                style={style}
              >
                {dayNumber}
              </span>
            )
          }

          const isPicked = value.days.includes(day)
          const isFirst = day === selectable(week)[0]
          // The name runs over the cells after it, on every row the week is on
          const showsName = isFirst || column === 0 || dayNumber === 1
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isPicked}
              aria-label={`${formatDay(day)}, ${week.owner.name}`}
              onClick={() => onChange(toggleDay(value, week.id, day))}
              className={`relative flex h-12 justify-center pt-1.5 text-sm font-semibold leading-5 ${
                isFirst ? 'rounded-l-lg' : ''
              } ${day === selectable(week).at(-1) ? 'rounded-r-lg' : ''} ${
                isPicked ? 'bg-green-700 text-white' : 'text-stone-900'
              }`}
              style={{
                ...style,
                ...(!isPicked && {
                  backgroundColor: getHouseholdTint(
                    week.owner.color,
                    week === selected ? 0.4 : 0.2,
                  ),
                }),
              }}
            >
              {dayNumber}
              {showsName && (
                <span className="pointer-events-none absolute bottom-1 left-1.5 z-[1] whitespace-nowrap text-[11px] font-medium leading-4">
                  {week.owner.name}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
        <span aria-live="polite" className="text-stone-700">
          {selected ? selected.label : 'Veldu daga úr einni viku'}
        </span>
        {selected && (
          <button
            type="button"
            onClick={() =>
              onChange({ week: selected.id, days: allSelected ? [] : selectable(selected) })
            }
            className="min-h-11 shrink-0 font-medium text-green-700 underline underline-offset-2"
          >
            {allSelected ? 'Afvelja alla' : 'Velja alla vikuna'}
          </button>
        )}
      </div>
    </section>
  )
}

function MonthButton({
  label,
  Icon,
  disabled,
  onClick,
}: { label: string; Icon: LucideIcon; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-30"
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}
