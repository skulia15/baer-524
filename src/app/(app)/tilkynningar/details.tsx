import { BackLink } from '@/components/ui/back-link'
import { formatDay, formatWeekRange } from '@/lib/dates'
import { weekHref } from '@/lib/rotation-year'
import type { WeekAllocation } from '@/types/db'
import Link from 'next/link'
import type { ReactNode } from 'react'

export type LinkedWeek = Pick<WeekAllocation, 'week_number' | 'week_start' | 'week_end'> & {
  household_id: string | null
  year: { year: number }
}

interface DetailsProps {
  title: string
  heading: string
  message: string | null
  status: string
  declineReason: string | null
  children: ReactNode
  actions: ReactNode
}

export function Details(props: DetailsProps) {
  return (
    <div className="px-4 py-1">
      <div className="mb-2 flex items-center gap-1">
        <BackLink href="/tilkynningar" />
        <h1 className="font-semibold text-stone-900">{props.title}</h1>
      </div>
      <div className="mb-4 space-y-3 rounded-xl border border-stone-200 p-4 text-sm text-stone-700">
        <p className="break-words text-base font-medium text-stone-900">{props.heading}</p>
        {props.children}
        {props.message && (
          <p className="whitespace-pre-line break-words rounded-lg bg-stone-50 px-3 py-2 italic">
            „{props.message}“
          </p>
        )}
        <p className="font-medium text-stone-800">{props.status}</p>
        {props.declineReason && (
          <p className="break-words text-red-700">Ástæða: {props.declineReason}</p>
        )}
      </div>
      {props.actions}
    </div>
  )
}

export function DayList({
  title,
  week,
  days,
}: { title: string; week: LinkedWeek; days: string[] }) {
  return (
    <div>
      <h2 className="font-semibold text-stone-900">{title}</h2>
      <Link
        href={weekHref(week.year.year, week.week_number)}
        className="flex min-h-11 items-center text-green-700 underline underline-offset-2"
      >
        Vika {week.week_number}, {formatWeekRange(week.week_start, week.week_end)}
      </Link>
      <ul className="space-y-1">
        {days.map((d) => (
          <li key={d}>{formatDay(d)}</li>
        ))}
      </ul>
    </div>
  )
}
