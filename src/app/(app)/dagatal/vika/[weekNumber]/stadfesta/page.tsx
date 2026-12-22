import { setDayPlans } from '@/actions/release'
import { DayForm } from '@/components/week/day-form'
import { FormPage } from '@/components/week/form-page'
import { formatWeekRange, today, weekDates } from '@/lib/dates'
import { unavailableDays } from '@/lib/day-notes'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { type WeekPageProps, loadWeek, weekMetadata } from '@/lib/week-page'
import { redirect } from 'next/navigation'

export const generateMetadata = (props: WeekPageProps) => weekMetadata('Staðfesta viku', props)

export default async function StadfestaPage(props: WeekPageProps) {
  const { supabase, profile, week, isOwn, isShared } = await loadWeek(props)
  const backHref = weekHref(week.year, week.week_number)
  if (!isOwn && !isShared) redirect(backHref)

  const [plans, releases] = await Promise.all([
    supabase
      .from('day_plan')
      .select('date')
      .eq('week_allocation_id', week.id)
      .eq('household_id', profile.household_id),
    supabase.from('day_release').select('date, status').eq('week_allocation_id', week.id),
  ])
  const days = weekDates(week.week_start)
  const notes = isShared
    ? unavailableDays(days, [], today())
    : unavailableDays(days, rows(releases), today())

  return (
    <FormPage
      backHref={backHref}
      title={isShared ? 'Skrá mætingu' : 'Staðfesta nýtingu'}
      subtitle={`Vika ${week.week_number} · ${formatWeekRange(week.week_start, week.week_end)}`}
    >
      <p className="mb-2 text-sm text-stone-600">
        {isShared
          ? 'Sameiginleg vika: merktu dagana sem fjölskyldan þín ætlar að vera í Bæ. Allar fjölskyldur sjá hverjir koma.'
          : 'Merktu dagana sem þú ætlar að vera í Bæ. Þetta er sýnilegt öllum fjölskyldum.'}
      </p>
      <DayForm
        label="Dagar í Bæ"
        days={days}
        notes={notes}
        // A day another household has since taken is dropped; past days stay as saved
        saved={rows(plans)
          .map((p) => p.date as string)
          .filter((d) => notes[d] !== 'Frátekinn')}
        allowEmpty
        action={setDayPlans.bind(null, week.id)}
        submitLabel="Vista"
        submittingLabel="Vistar…"
        successMessage={isShared ? 'Skráning vistuð' : 'Dagar staðfestir'}
        doneHref={backHref}
      />
    </FormPage>
  )
}
