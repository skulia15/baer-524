'use server'

import { getActor } from '@/lib/actor'
import { today } from '@/lib/dates'
import { dbError } from '@/lib/errors'
import { type Cancelled, creator, headsOf, notify, notifyCancelled } from '@/lib/notify'
import type { ActionResult } from '@/lib/result'
import { createServiceClient } from '@/lib/supabase/service'

const PENDING = ['pending_own_head', 'pending_releasing_head']
const NOT_PENDING = 'Beiðni er ekki í bíðstöðu'

export async function createRequest(
  targetAllocationId: string,
  requestedDays: string[],
  senderMessage?: string,
): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, user, profile } = actor

  const { data: allocation } = await supabase
    .from('week_allocation')
    .select('year_id, household_id, week_number')
    .eq('id', targetAllocationId)
    .single()
  if (!allocation) return { error: 'Vika ekki fundin' }

  if (allocation.household_id === profile.household_id) return { error: 'Þetta er þín vika' }
  const days = [...new Set(requestedDays)].sort()
  if (days.length === 0) return { error: 'Veldu að minnsta kosti einn dag' }
  if (days[0] < today()) return { error: 'Ekki er hægt að óska eftir liðnum dögum' }

  const { data: releasedDays } = await supabase
    .from('day_release')
    .select('date')
    .eq('week_allocation_id', targetAllocationId)
    .eq('status', 'released')
    .in('date', days)
  if (releasedDays?.length !== days.length) {
    return { error: 'Einn eða fleiri dagar eru ekki lausir' }
  }

  const { data: alreadySent } = await supabase
    .from('request')
    .select('id')
    .eq('target_week_allocation_id', targetAllocationId)
    .eq('requesting_household_id', profile.household_id)
    .in('status', PENDING)
    .overlaps('requested_days', days)
  if (alreadySent?.length) {
    return { error: 'Fjölskyldan þín hefur þegar óskað eftir einhverjum þessara daga' }
  }

  const isHead = profile.role === 'head'
  const { data: request, error } = await createServiceClient()
    .from('request')
    .insert({
      year_id: allocation.year_id,
      requesting_household_id: profile.household_id,
      target_week_allocation_id: targetAllocationId,
      requested_days: days,
      status: isHead ? 'pending_releasing_head' : 'pending_own_head',
      created_by: user.id,
      sender_message: senderMessage?.trim() || null,
    })
    .select()
    .single()
  if (error) return dbError('createRequest', error)

  if (isHead) {
    await notifyReleasingHeads(request.id, allocation, senderMessage)
  } else {
    await notify(await headsOf(profile.household_id), {
      type: 'member_action_pending',
      message: 'Fjölskyldumeðlimur sendi beiðni – bíður samþykkis',
      reference: { type: 'request', id: request.id },
      email: { subject: 'Fjölskyldumeðlimur bíður samþykkis', note: senderMessage },
    })
  }

  return { success: true }
}

async function notifyReleasingHeads(
  requestId: string,
  allocation: { household_id: string | null; week_number: number },
  note?: string | null,
) {
  await notify(await headsOf(allocation.household_id), {
    type: 'request_received',
    message: `Beiðni um daga í viku ${allocation.week_number}`,
    reference: { type: 'request', id: requestId },
    email: { subject: 'Beiðni um daga', note },
  })
}

export async function approveRequest(requestId: string): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, profile } = actor
  if (profile.role !== 'head') return { error: 'Aðeins eigendur geta samþykkt' }

  const { data: request } = await supabase
    .from('request')
    .select('*, allocation:target_week_allocation_id(household_id, week_number, year_id)')
    .eq('id', requestId)
    .single()
  if (!request) return { error: 'Beiðni ekki fundin' }

  if (request.status === 'pending_own_head') {
    if (profile.household_id !== request.requesting_household_id) {
      return { error: 'Þú getur ekki samþykkt þessa beiðni' }
    }
    const { data: moved, error } = await createServiceClient()
      .from('request')
      .update({ status: 'pending_releasing_head' })
      .eq('id', requestId)
      .eq('status', 'pending_own_head')
      .select('id')
    if (error) return dbError('approveRequest', error)
    if (!moved?.length) return { error: NOT_PENDING }

    await notifyReleasingHeads(requestId, request.allocation, request.sender_message)
    return { success: true }
  }

  if (request.status !== 'pending_releasing_head') return { error: NOT_PENDING }

  const { data: result, error } = await createServiceClient().rpc('approve_request', {
    p_request: requestId,
    p_household: profile.household_id,
  })
  if (error) return dbError('approveRequest', error)
  if (result.status !== 'ok') {
    const messages: Record<string, string> = {
      not_pending: NOT_PENDING,
      not_yours: 'Þú getur ekki samþykkt þessa beiðni',
      past: 'Dagarnir eru liðnir. Þú getur hafnað beiðninni.',
      taken: 'Einn eða fleiri dagar eru ekki lengur lausir. Þú getur hafnað beiðninni.',
    }
    return { error: messages[result.status] }
  }

  await notifyCancelled(result.cancelled as Cancelled, 'annar fékk dagana')
  await notify(await creator(request.created_by), {
    type: 'request_resolved',
    message: 'Beiðni þín var samþykkt',
    reference: { type: 'request', id: requestId },
    email: { subject: 'Beiðni þín samþykkt' },
  })
  return { success: true }
}

export async function declineRequest(requestId: string, reason?: string): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor
  const { supabase, profile } = actor
  if (profile.role !== 'head') return { error: 'Aðeins eigendur geta hafnað' }

  const { data: request } = await supabase
    .from('request')
    .select(
      'created_by, requesting_household_id, allocation:target_week_allocation_id(household_id)',
    )
    .eq('id', requestId)
    .single()
  if (!request) return { error: 'Beiðni ekki fundin' }

  const releasingHouseholdId = (request.allocation as unknown as { household_id: string } | null)
    ?.household_id
  if (
    profile.household_id !== request.requesting_household_id &&
    profile.household_id !== releasingHouseholdId
  ) {
    return { error: 'Þú getur ekki hafnað þessari beiðni' }
  }

  const { data: declined, error } = await createServiceClient()
    .from('request')
    .update({
      status: 'declined',
      decline_reason: reason?.trim() || null,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .in('status', PENDING)
    .select('id')
  if (error) return dbError('declineRequest', error)
  if (!declined?.length) return { error: NOT_PENDING }

  await notify(await creator(request.created_by), {
    type: 'request_resolved',
    message: reason ? `Beiðni hafnað: ${reason}` : 'Beiðni hafnað',
    reference: { type: 'request', id: requestId },
    email: { subject: 'Beiðni þinni hafnað' },
  })
  return { success: true }
}

export async function cancelRequest(requestId: string): Promise<ActionResult> {
  const actor = await getActor()
  if ('error' in actor) return actor

  const { data: cancelled, error } = await createServiceClient()
    .from('request')
    .update({ status: 'cancelled', resolved_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('requesting_household_id', actor.profile.household_id)
    .in('status', PENDING)
    .select('id')
  if (error) return dbError('cancelRequest', error)
  if (!cancelled?.length) return { error: NOT_PENDING }
  return { success: true }
}
