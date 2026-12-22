import 'server-only'
import { formatDays, plural } from '@/lib/booking-text'
import { rows } from '@/lib/query'
import type { createClient } from '@/lib/supabase/server'
import type { Request, SwapProposal } from '@/types/db'

type Supabase = Awaited<ReturnType<typeof createClient>>
type Named = { name: string }
type RequestRow = Request & {
  sender: Named
  week: { week_number: number; household_id: string | null; household: Named | null }
}
type SwapRow = SwapProposal & {
  a: Named
  b: Named
  week_a: { week_number: number }
  week_b: { week_number: number }
}

export type PendingItem = {
  id: string
  href: string
  title: string
  days: string
  createdAt: string
  /** Household whose heads can answer it now */
  answers: { id: string | null; name: string | undefined }
}

const REQUEST_COLUMNS =
  '*, sender:requesting_household_id(name), week:target_week_allocation_id!inner(week_number, household_id, household:household_id(name))'

/** Every unanswered request and swap in any year that the household sent or can answer */
export async function loadPending(supabase: Supabase, householdId: string) {
  const [incoming, sent, swaps] = await Promise.all([
    supabase
      .from('request')
      .select(REQUEST_COLUMNS)
      .eq('status', 'pending_releasing_head')
      .eq('week.household_id', householdId),
    supabase
      .from('request')
      .select(REQUEST_COLUMNS)
      .in('status', ['pending_own_head', 'pending_releasing_head'])
      .eq('requesting_household_id', householdId),
    supabase
      .from('swap_proposal')
      .select(
        '*, a:household_a_id(name), b:household_b_id(name), week_a:allocation_a_id(week_number), week_b:allocation_b_id(week_number)',
      )
      .or(
        `and(household_a_id.eq.${householdId},status.in.(pending_own_head,pending_other_head)),and(household_b_id.eq.${householdId},status.eq.pending_other_head)`,
      ),
  ])
  const requestRows = [...rows(incoming), ...rows(sent)] as unknown as RequestRow[]
  const swapRows = rows(swaps) as unknown as SwapRow[]

  // Within the family it matters which person asked
  const ownIds = [...requestRows, ...swapRows]
    .filter((r) => r.status === 'pending_own_head' && r.created_by)
    .map((r) => r.created_by as string)
  const people = ownIds.length
    ? rows(await supabase.from('profile').select('id, name').in('id', ownIds))
    : []
  const nameOf = (r: Request | SwapProposal, household: string) =>
    (r.status === 'pending_own_head' && people.find((p) => p.id === r.created_by)?.name) ||
    household

  const items: PendingItem[] = [
    ...requestRows.map((r) => ({
      id: r.id,
      href: `/tilkynningar/beidni/${r.id}`,
      title: `${nameOf(r, r.sender.name)} óskar eftir ${plural(r.requested_days.length, 'degi', 'dögum')} í viku ${r.week.week_number}`,
      days: formatDays(r.requested_days),
      createdAt: r.created_at,
      answers:
        r.status === 'pending_own_head'
          ? { id: r.requesting_household_id, name: r.sender.name }
          : { id: r.week.household_id, name: r.week.household?.name },
    })),
    ...swapRows.map((s) => ({
      id: s.id,
      href: `/tilkynningar/skipti/${s.id}`,
      title: `${nameOf(s, s.a.name)} vill skipta: vika ${s.week_a.week_number} fyrir viku ${s.week_b.week_number}`,
      days: `${formatDays(s.days_a)} ↔ ${formatDays(s.days_b)}`,
      createdAt: s.created_at,
      answers:
        s.status === 'pending_own_head'
          ? { id: s.household_a_id, name: s.a.name }
          : { id: s.household_b_id, name: s.b.name },
    })),
  ].sort((x, y) => y.createdAt.localeCompare(x.createdAt))

  return {
    awaitingUs: items.filter((i) => i.answers.id === householdId),
    awaitingOthers: items.filter((i) => i.answers.id !== householdId),
  }
}
