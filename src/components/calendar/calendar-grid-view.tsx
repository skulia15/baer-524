import { getHolidays } from 'fridagar'
import type { CalendarData } from './calendar-view'
import { MonthGrid } from './month-grid'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

export function CalendarGridView(data: CalendarData) {
  // fridagar dates are UTC midnight
  const holidays = new Map(
    getHolidays(data.year).map((h) => [h.date.toISOString().slice(0, 10), h.description]),
  )

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-x-8">
      {MONTHS.map((month) => (
        <MonthGrid key={month} month={month} holidays={holidays} {...data} />
      ))}
    </div>
  )
}
