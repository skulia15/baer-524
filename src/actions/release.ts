'use server'

import { getActor } from '@/lib/actor'
import { isAdmin } from '@/lib/admin'
import { formatDays, plural } from '@/lib/booking-text'
import { areDaysInWeek, today } from '@/lib/dates'
import { dbError } from '@/lib/errors'
import { type Cancelled, notify, notifyCancelled } from '@/lib/notify'
import type { ActionResult } from '@/lib/result'
import { weekHref } from '@/lib/rotation-year'
import { createServiceClient } from '@/lib/supabase/service'

export async function releaseDays(
  weekAllocationId: string,
  dates: string[],
): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, user, profile } = actor

  const { data: allocation } = await supabase
    .from('week_allocation')
    .select('*, year:year_id(house_id, year)')
    .eq('id', weekAllocationId)
    .single()
  if (!allocation) return { error: 'Vika ekki fundin' }

  if (allocation.household_id !== profile.household_id) {
    return { error: 'Þetta er ekki þín vika' }
  }
  if (profile.role !== 'head' && !isAdmin(user)) {
    return { error: 'Aðeins eigendur geta losað daga' }
  }

  if (allocation.type !== 'household') {
    return { error: 'Ekki er hægt að losa daga í sameiginlegri viku' }
  }
  if (!areDaysInWeek(dates, allocation.week_start)) {
    return { error: 'Dagar verða að vera innan vikunnar' }
  }
  if (dates.some((d) => d < today())) return { error: 'Ekki er hægt að losa liðna daga' }

  // Days already released or taken are left as they are
  const { data: added, error } = await createServiceClient()
    .from('day_release')
    .upsert(
      dates.map((date) => ({
        week_allocation_id: weekAllocationId,
        date,
        status: 'released' as const,
        claimed_by_household_id: null,
      })),
      { onConflict: 'week_allocation_id,date', ignoreDuplicates: true },
    )
    .select('date')
  if (error) return dbError('releaseDays', error)
  if (!added?.length) return { error: 'Dagarnir eru þegar lausir eða teknir' }

  const { house_id, year } = allocation.year as { house_id: string; year: number }
  const { data: households } = await supabase
    .from('household')
    .select('id, name')
    .eq('house_id', house_id)
  const name = households?.find((h) => h.id === profile.household_id)?.name
  const { data: others } = await createServiceClient()
    .from('profile')
    .select('id, email')
    .in(
      'household_id',
      (households ?? []).map((h) => h.id).filter((id) => id !== profile.household_id),
    )
  const count = plural(added.length, 'dag', 'daga')
  const days = formatDays(added.map((d) => d.date))
  await notify(others ?? [], {
    type: 'release',
    message: `${name} losaði ${count} í viku ${allocation.week_number}: ${days}`,
    reference: { type: 'week_allocation', id: weekAllocationId },
    email: {
      subject: 'Dagar lausir í Bæ',
      path: weekHref(year, allocation.week_number),
      trial: true,
    },
  })

  return { success: true }
}

export async function setDayPlans(
  weekAllocationId: string,
  dates: string[],
): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, profile } = actor

  const { data: alloc } = await supabase
    .from('week_allocation')
    .select('household_id, type, week_start')
    .eq('id', weekAllocationId)
    .single()
  // Own weeks: the owning household plans its days. Shared weeks: every household may sign up.
  const isShared = alloc?.type !== 'household'
  if (!alloc || (!isShared && alloc.household_id !== profile.household_id)) {
    return { error: 'Ekki heimild' }
  }
  if (dates.length > 0 && !areDaysInWeek(dates, alloc.week_start)) {
    return { error: 'Dagar verða að vera innan vikunnar' }
  }
  if (!isShared && dates.length > 0) {
    const { data: taken, error } = await supabase
      .from('day_release')
      .select('id')
      .eq('week_allocation_id', weekAllocationId)
      .eq('status', 'claimed')
      .in('date', dates)
    if (error) return dbError('setDayPlans', error)
    if (taken.length > 0) return { error: 'Önnur fjölskylda á einhvern þessara daga' }
  }

  // Add before removing, so a failure halfway never loses saved days
  if (dates.length > 0) {
    const { error } = await supabase.from('day_plan').upsert(
      dates.map((date) => ({
        week_allocation_id: weekAllocationId,
        date,
        household_id: profile.household_id,
      })),
      { onConflict: 'week_allocation_id,date,household_id', ignoreDuplicates: true },
    )
    if (error) return dbError('setDayPlans', error)
  }

  const { data: saved, error: readErr } = await supabase
    .from('day_plan')
    .select('id, date')
    .eq('week_allocation_id', weekAllocationId)
    .eq('household_id', profile.household_id)
  if (readErr) return dbError('setDayPlans', readErr)
  const removed = (saved ?? []).filter((p) => !dates.includes(p.date)).map((p) => p.id)
  if (removed.length > 0) {
    const { error } = await supabase.from('day_plan').delete().in('id', removed)
    if (error) return dbError('setDayPlans', error)
  }

  return { success: true }
}

export async function retractRelease(dayReleaseIds: string[]): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  if (actor.profile.role !== 'head' && !isAdmin(actor.user)) {
    return { error: 'Aðeins eigendur geta afturkallað lausa daga' }
  }

  const { data: result, error } = await createServiceClient().rpc('retract_release', {
    p_days: dayReleaseIds,
    p_household: actor.profile.household_id,
  })
  if (error) return dbError('retractRelease', error)
  if (result.status !== 'ok') {
    return { error: 'Einn eða fleiri dagar fundust ekki eða eru þegar teknir' }
  }

  await notifyCancelled(result.cancelled as Cancelled, 'dagarnir eru ekki lengur lausir')
  return { success: true }
}
