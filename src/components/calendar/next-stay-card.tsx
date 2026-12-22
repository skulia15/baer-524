import { plural } from '@/lib/booking-text'
import { getHouseholdStyle } from '@/lib/colors'
import { formatDay, formatWeekRange } from '@/lib/dates'
import type { NextStay } from '@/lib/next-stay'
import { weekHref } from '@/lib/rotation-year'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

export function NextStayCard({ stay, color }: { stay: NextStay; color: string | undefined }) {
  const { start, end, daysUntil, week } = stay
  const isNow = daysUntil === 0
  const range = start === end ? formatDay(start).toLowerCase() : formatWeekRange(start, end)

  return (
    <Link
      href={weekHref(week.year, week.week_number)}
      className="flex items-center justify-between gap-3 rounded-xl px-4 py-3"
      style={getHouseholdStyle(color ?? '#57534e')}
    >
      <span>
        <span className="block text-sm">
          {isNow
            ? 'Þið eigið húsið núna'
            : `Næst hjá ykkur · ${daysUntil === 1 ? 'á morgun' : `eftir ${plural(daysUntil, 'dag', 'daga')}`}`}
        </span>
        <span className="block font-semibold">
          {isNow ? `til ${formatDay(end).toLowerCase()}` : range}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0" />
    </Link>
  )
}
