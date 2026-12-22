import { createRequest } from '@/actions/request'
import { DayForm } from '@/components/week/day-form'
import { FormPage } from '@/components/week/form-page'
import { formatWeekRange, today } from '@/lib/dates'
import type { DayNotes } from '@/lib/day-notes'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { type WeekPageProps, loadWeek, weekMetadata } from '@/lib/week-page'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export const generateMetadata = (props: WeekPageProps) =>
  weekMetadata('Óska eftir dögum í viku', props)

export default async function BeidniPage(props: WeekPageProps) {
  const { supabase, profile, week, isOwn } = await loadWeek(props)
  const backHref = weekHref(week.year, week.week_number)
  if (isOwn) redirect(backHref)

  const [releases, sent] = await Promise.all([
    supabase
      .from('day_release')
      .select('date')
      .eq('week_allocation_id', week.id)
      .eq('status', 'released')
      .gte('date', today())
      .order('date'),
    supabase
      .from('request')
      .select('requested_days')
      .eq('target_week_allocation_id', week.id)
      .eq('requesting_household_id', profile.household_id)
      .in('status', ['pending_own_head', 'pending_releasing_head']),
  ])
  const days = rows(releases).map((r) => r.date as string)
  const notes: DayNotes = Object.fromEntries(
    rows(sent).flatMap((r) => (r.requested_days as string[]).map((d) => [d, 'Beiðni þegar send'])),
  )
  const owner = week.household ? `${week.household.name} · ` : ''

  return (
    <FormPage
      backHref={backHref}
      title="Óska eftir dögum"
      subtitle={`Vika ${week.week_number} · ${owner}${formatWeekRange(week.week_start, week.week_end)}`}
    >
      {days.length === 0 ? (
        <>
          <p className="text-sm text-stone-600">Engir lausir dagar eru í þessari viku.</p>
          <Link
            href="/dagatal/laust"
            className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-green-700 px-4 text-sm font-medium text-white transition-colors hover:bg-green-800"
          >
            Sjá alla lausa daga
          </Link>
        </>
      ) : (
        <>
          <p className="mb-2 text-sm text-stone-600">Veldu dagana sem þú óskar eftir.</p>
          <DayForm
            label="Dagar til að óska eftir"
            days={days}
            notes={notes}
            withMessage
            action={createRequest.bind(null, week.id)}
            submitLabel="Senda beiðni"
            submittingLabel="Sendir…"
            successMessage="Beiðni send"
            doneHref={backHref}
          />
        </>
      )}
    </FormPage>
  )
}
