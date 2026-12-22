'use server'

import { getActor } from '@/lib/actor'
import { areDaysInWeek, today } from '@/lib/dates'
import { dbError } from '@/lib/errors'
import { type Cancelled, creator, headsOf, notify, notifyCancelled } from '@/lib/notify'
import type { ActionResult } from '@/lib/result'
import { createServiceClient } from '@/lib/supabase/service'

const PENDING = ['pending_own_head', 'pending_other_head']
const NOT_PENDING = 'Tillaga er ekki í bíðstöðu'

export async function createSwap(
  allocationAId: string,
  selectedA: string[],
  allocationBId: string,
  selectedB: string[],
  senderMessage?: string,
): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, user, profile } = actor
  const daysA = [...new Set(selectedA)].sort()
  const daysB = [...new Set(selectedB)].sort()

  const { data: allocationA } = await supabase
    .from('week_allocation')
    .select('year_id, household_id, week_number, week_start, type')
    .eq('id', allocationAId)
    .single()
  if (!allocationA) return { error: 'Vika A ekki fundin' }
  if (allocationA.household_id !== profile.household_id) return { error: 'Þetta er ekki þín vika' }

  const { data: allocationB } = await supabase
    .from('week_allocation')
    .select('household_id, week_number, week_start, type')
    .eq('id', allocationBId)
    .single()
  if (!allocationB) return { error: 'Vika B ekki fundin' }
  if (!allocationB.household_id || allocationB.household_id === profile.household_id) {
    return { error: 'Veldu viku annarrar fjölskyldu' }
  }

  if (allocationA.type !== 'household' || allocationB.type !== 'household') {
    return { error: 'Ekki er hægt að skipta á sameiginlegum vikum' }
  }

  if (
    !areDaysInWeek(daysA, allocationA.week_start) ||
    !areDaysInWeek(daysB, allocationB.week_start)
  ) {
    return { error: 'Dagar verða að vera innan viðkomandi viku' }
  }
  if (daysA[0] < today() || daysB[0] < today()) {
    return { error: 'Ekki er hægt að skipta á liðnum dögum' }
  }

  const { data: claimed } = await supabase
    .from('day_release')
    .select('week_allocation_id, date')
    .in('week_allocation_id', [allocationAId, allocationBId])
    .eq('status', 'claimed')
  if (
    claimed?.some((c) => (c.week_allocation_id === allocationAId ? daysA : daysB).includes(c.date))
  ) {
    return { error: 'Einn eða fleiri dagar eru þegar teknir' }
  }

  const isHead = profile.role === 'head'
  const { data: swap, error } = await createServiceClient()
    .from('swap_proposal')
    .insert({
      year_id: allocationA.year_id,
      household_a_id: profile.household_id,
      allocation_a_id: allocationAId,
      days_a: daysA,
      household_b_id: allocationB.household_id,
      allocation_b_id: allocationBId,
      days_b: daysB,
      status: isHead ? 'pending_other_head' : 'pending_own_head',
      created_by: user.id,
      sender_message: senderMessage?.trim() || null,
    })
    .select()
    .single()
  if (error) return dbError('createSwap', error)

  const reference = { type: 'swap_proposal' as const, id: swap.id }
  if (isHead) {
    await notify(await headsOf(allocationB.household_id), {
      type: 'swap_received',
      message: `Skiptatillaga fyrir viku ${allocationA.week_number} / ${allocationB.week_number}`,
      reference,
      email: { subject: 'Skiptatillaga móttekin', note: senderMessage },
    })
  } else {
    await notify(await headsOf(profile.household_id), {
      type: 'member_action_pending',
      message: 'Fjölskyldumeðlimur sendi skiptatillögu – bíður samþykkis',
      reference,
      email: { subject: 'Fjölskyldumeðlimur bíður samþykkis', note: senderMessage },
    })
  }

  return { success: true }
}

export async function approveSwap(swapId: string): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, profile } = actor
  if (profile.role !== 'head') return { error: 'Aðeins eigendur geta samþykkt' }

  const { data: swap } = await supabase.from('swap_proposal').select('*').eq('id', swapId).single()
  if (!swap) return { error: 'Skiptatillaga ekki fundin' }
  const reference = { type: 'swap_proposal' as const, id: swapId }

  if (swap.status === 'pending_own_head') {
    if (profile.household_id !== swap.household_a_id) {
      return { error: 'Þú getur ekki samþykkt þessa tillögu' }
    }
    const { data: moved, error } = await createServiceClient()
      .from('swap_proposal')
      .update({ status: 'pending_other_head' })
      .eq('id', swapId)
      .eq('status', 'pending_own_head')
      .select('id')
    if (error) return dbError('approveSwap', error)
    if (!moved?.length) return { error: NOT_PENDING }

    const message = 'Skiptatillaga bíður samþykkis þíns'
    await notify(await headsOf(swap.household_b_id), {
      type: 'swap_received',
      message,
      reference,
      email: { subject: message, note: swap.sender_message },
    })
    return { success: true }
  }

  if (swap.status !== 'pending_other_head') return { error: NOT_PENDING }

  const { data: result, error } = await createServiceClient().rpc('approve_swap', {
    p_swap: swapId,
    p_household: profile.household_id,
  })
  if (error) return dbError('approveSwap', error)
  if (result.status !== 'ok') {
    const messages: Record<string, string> = {
      not_pending: NOT_PENDING,
      not_yours: 'Þú getur ekki samþykkt þessa tillögu',
      week_moved: 'Önnur vikan hefur skipt um eiganda. Þú getur hafnað tillögunni.',
      past: 'Dagarnir eru liðnir. Þú getur hafnað tillögunni.',
      taken: 'Einn eða fleiri dagar eru þegar teknir. Þú getur hafnað tillögunni.',
    }
    return { error: messages[result.status] }
  }

  await notifyCancelled(result.cancelled as Cancelled, 'dagarnir skiptu um hendur')
  await notify(await creator(swap.created_by), {
    type: 'swap_resolved',
    message: 'Skiptatillaga þín var samþykkt',
    reference,
    email: { subject: 'Skiptatillaga þín samþykkt' },
  })
  return { success: true }
}

export async function declineSwap(swapId: string, reason?: string): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, profile } = actor
  if (profile.role !== 'head') return { error: 'Aðeins eigendur geta hafnað' }

  const { data: swap } = await supabase
    .from('swap_proposal')
    .select('created_by, household_a_id, household_b_id')
    .eq('id', swapId)
    .single()
  if (!swap) return { error: 'Tillaga ekki fundin' }

  if (
    profile.household_id !== swap.household_a_id &&
    profile.household_id !== swap.household_b_id
  ) {
    return { error: 'Þú getur ekki hafnað þessari tillögu' }
  }

  const { data: declined, error } = await createServiceClient()
    .from('swap_proposal')
    .update({
      status: 'declined',
      decline_reason: reason?.trim() || null,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', swapId)
    .in('status', PENDING)
    .select('id')
  if (error) return dbError('declineSwap', error)
  if (!declined?.length) return { error: NOT_PENDING }

  await notify(await creator(swap.created_by), {
    type: 'swap_resolved',
    message: reason ? `Skiptatillögu hafnað: ${reason}` : 'Skiptatillögu hafnað',
    reference: { type: 'swap_proposal', id: swapId },
    email: { subject: 'Skiptatillögu hafnað' },
  })
  return { success: true }
}

export async function cancelSwap(swapId: string): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor

  const { data: cancelled, error } = await createServiceClient()
    .from('swap_proposal')
    .update({ status: 'cancelled', resolved_at: new Date().toISOString() })
    .eq('id', swapId)
    .eq('household_a_id', actor.profile.household_id)
    .in('status', PENDING)
    .select('id')
  if (error) return dbError('cancelSwap', error)
  if (!cancelled?.length) return { error: NOT_PENDING }
  return { success: true }
}
