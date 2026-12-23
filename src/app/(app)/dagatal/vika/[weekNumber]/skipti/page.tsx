import { FormPage } from '@/components/week/form-page'
import type { SwapWeek } from '@/components/week/swap-calendar'
import { SwapForm } from '@/components/week/swap-form'
import { formatWeekRange, today, weekDates } from '@/lib/dates'
import { unavailableDays } from '@/lib/day-notes'
import { upcomingWeeks } from '@/lib/open-days'
import { rows } from '@/lib/query'
import { weekHref } from '@/lib/rotation-year'
import { type WeekPageProps, loadWeek, weekMetadata } from '@/lib/week-page'

export const generateMetadata = (props: WeekPageProps) =>
  weekMetadata('Leggja til skipti, vika', props)

export default async function SkiptiPage(props: WeekPageProps) {
  const { supabase, profile, week } = await loadWeek(props)
  const [upcoming, claimed, households] = await Promise.all([
    upcomingWeeks(supabase),
    supabase
      .from('day_release')
      .select('week_allocation_id, date, status')
      .eq('status', 'claimed')
      .gte('date', today()),
    supabase.from('household').select('id, name, color'),
  ])
  const claimedRows = rows(claimed)
  const ownerById = new Map(rows(households).map((h) => [h.id, h]))

  const mine: SwapWeek[] = []
  const others: SwapWeek[] = []
  for (const w of upcoming) {
    const owner = ownerById.get(w.household_id ?? '')
    if (w.type !== 'household' || !owner) continue
    const days = weekDates(w.week_start)
    const notes = unavailableDays(
      days,
      claimedRows.filter((r) => r.week_allocation_id === w.id),
      today(),
    )
    if (days.every((d) => notes[d])) continue
    const isMine = w.household_id === profile.household_id
    const label = `V.${w.week_number} · ${formatWeekRange(w.week_start, w.week_end)}`
    ;(isMine ? mine : others).push({ id: w.id, label, owner, days, notes })
  }

  const backHref = weekHref(week.year, week.week_number)
  return (
    <FormPage
      backHref={backHref}
      title="Leggja til skipti"
      subtitle="Bjóddu daga úr þinni viku fyrir daga annarrar fjölskyldu."
    >
      {mine.length === 0 || others.length === 0 ? (
        <p className="text-sm text-stone-600">
          {mine.length === 0
            ? 'Fjölskyldan þín á enga viku fram undan til að bjóða.'
            : 'Engar vikur annarra fjölskyldna eru fram undan.'}
        </p>
      ) : (
        <SwapForm mine={mine} others={others} currentId={week.id} doneHref={backHref} />
      )}
    </FormPage>
  )
}
