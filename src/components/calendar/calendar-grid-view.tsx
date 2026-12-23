import { lastMonth } from '@/lib/calendar'
import { getHolidays } from 'fridagar'
import type { CalendarData } from './calendar-view'
import { MonthGrid } from './month-grid'

export function CalendarGridView(data: CalendarData) {
  // Months past December belong to the next year, and show once that year is set up
  const months = Array.from({ length: lastMonth(data.year, data.today) }, (_, i) => ({
    year: data.year + Math.floor(i / 12),
    month: (i % 12) + 1,
  })).filter(
    ({ year, month }) =>
      year === data.year ||
      data.weeks.some((w) => w.week_end >= `${year}-${String(month).padStart(2, '0')}-01`),
  )
  // fridagar dates are UTC midnight
  const holidays = new Map(
    [data.year, data.year + 1]
      .flatMap((year) => getHolidays(year))
      .map((h) => [h.date.toISOString().slice(0, 10), h.description]),
  )

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-x-8">
      {months.map(({ year, month }) => (
        <MonthGrid
          key={`${year}-${month}`}
          {...data}
          year={year}
          month={month}
          showYear={year !== data.year}
          holidays={holidays}
        />
      ))}
    </div>
  )
}
