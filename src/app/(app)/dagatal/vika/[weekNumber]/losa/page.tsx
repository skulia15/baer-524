import { releaseDays } from '@/actions/release'
import { DayForm } from '@/components/week/day-form'
import { FormPage } from '@/components/week/form-page'
import { formatWeekRange, today, weekDates } from '@/lib/dates'
import { unreleasableDays } from '@/lib/day-notes'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { type WeekPageProps, loadWeek, weekMetadata } from '@/lib/week-page'
import { redirect } from 'next/navigation'

export const generateMetadata = (props: WeekPageProps) => weekMetadata('Losa daga í viku', props)

export default async function LosaPage(props: WeekPageProps) {
  const { supabase, week, isOwn, isShared, canRelease } = await loadWeek(props)
  const backHref = weekHref(week.year, week.week_number)
  if (!canRelease || !isOwn || isShared) redirect(backHref)

  const releases = rows(
    await supabase.from('day_release').select('date, status').eq('week_allocation_id', week.id),
  )
  const days = weekDates(week.week_start)
  const notes = unreleasableDays(days, releases, today())

  return (
    <FormPage
      backHref={backHref}
      title="Gera daga lausa"
      subtitle={`Vika ${week.week_number} · ${formatWeekRange(week.week_start, week.week_end)}`}
    >
      <p className="mb-2 text-sm text-stone-600">
        {days.every((d) => notes[d])
          ? 'Enginn dagur er eftir til að losa í þessari viku.'
          : 'Veldu dagana sem aðrar fjölskyldur mega óska eftir.'}
      </p>
      <DayForm
        label="Dagar til að losa"
        days={days}
        notes={notes}
        action={releaseDays.bind(null, week.id)}
        submitLabel="Losa valda daga"
        submittingLabel="Vistar…"
        successMessage="Dagar losaðir"
        doneHref={backHref}
      />
    </FormPage>
  )
}
