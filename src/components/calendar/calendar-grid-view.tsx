import { visibleMonths } from '@/lib/calendar'
import { getHolidays } from 'fridagar'
import type { CalendarData } from './calendar-view'
import { MonthGrid } from './month-grid'

export function CalendarGridView(data: CalendarData) {
  // fridagar dates are UTC midnight
  const holidays = new Map(
    getHolidays(data.year).map((h) => [h.date.toISOString().slice(0, 10), h.description]),
  )

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-stone-700">
        <span className="flex items-center gap-1.5">
          <span className="rounded bg-white px-1 text-[11px] font-semibold text-green-800 ring-1 ring-green-700">
            laust
          </span>
          Laus dagur
        </span>
        <span className="flex items-center gap-1.5">
          <span className="rounded bg-stone-800 px-1 text-[11px] font-semibold text-white">
            Nafn
          </span>
          Frátekinn dagur
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-red-700" />
          Frídagur
        </span>
      </div>
      {visibleMonths(data.year, data.today).map((month) => (
        <MonthGrid key={month} month={month} holidays={holidays} {...data} />
      ))}
    </>
  )
}
