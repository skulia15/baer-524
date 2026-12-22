'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { getLastVisit } from './last-visit'

interface Props {
  weekStart: string
  weekEnd: string
  today: string
}

export function CalendarBackLink({ weekStart, weekEnd, today }: Props) {
  const [startYear, endYear] = [weekStart, weekEnd].map((d) => Number(d.slice(0, 4)))
  // The week around New Year is in both calendars: go back to the one the reader came from
  const cameFrom = getLastVisit()?.year
  const thisYear = Number(today.slice(0, 4))
  const year = cameFrom === endYear || (!cameFrom && thisYear === endYear) ? endYear : startYear

  return (
    <Link
      href={`/dagatal?ar=${year}`}
      // CalendarView puts the reader back where they were
      scroll={false}
      className="-ml-2 flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-green-700"
    >
      <ArrowLeft className="h-4 w-4" />
      Dagatal
    </Link>
  )
}
