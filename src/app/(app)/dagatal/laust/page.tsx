import { BackLink } from '@/components/ui/back-link'
import { formatDay, formatWeekRange } from '@/lib/dates'
import { loadOpenDays } from '@/lib/open-days'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { requireMember } from '@/lib/session'
import { CalendarPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Lausir dagar' }

export default async function LausirDagarPage() {
  const { supabase, profile } = await requireMember()
  const [open, households] = await Promise.all([
    loadOpenDays(supabase, profile.household_id),
    supabase.from('household').select('id, name, color'),
  ])
  const householdById = new Map(rows(households).map((h) => [h.id, h]))

  return (
    <div>
      <div className="flex items-center gap-1 border-b border-stone-100 px-4 py-1">
        <BackLink href="/dagatal" />
        <h1 className="font-semibold text-stone-900">Lausir dagar</h1>
      </div>

      {open.length === 0 && (
        <p className="px-4 py-8 text-center text-sm text-stone-600">Engir lausir dagar núna</p>
      )}

      <div className="divide-y divide-stone-100">
        {open.map(({ week, dates }) => {
          const hh = week.household_id ? householdById.get(week.household_id) : null
          return (
            <section key={week.id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-medium text-stone-900">
                    {hh && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: hh.color }}
                      />
                    )}
                    Vika {week.week_number}
                    {hh && ` · ${hh.name}`}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {formatWeekRange(week.week_start, week.week_end)}
                    {week.year !== open[0].week.year && ` ${week.week_end.slice(0, 4)}`}
                  </p>
                </div>
                <Link
                  href={weekHref(week.year, week.week_number, 'beidni')}
                  aria-label={`Óska eftir dögum í viku ${week.week_number}`}
                  className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-green-700 px-3 text-sm font-medium text-white transition-colors hover:bg-green-800"
                >
                  <CalendarPlus className="h-4 w-4" />
                  Óska eftir
                </Link>
              </div>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {dates.map((d) => (
                  <li
                    key={d}
                    className="rounded-full bg-orange-50 px-2.5 py-0.5 text-sm text-orange-800"
                  >
                    {formatDay(d)}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
