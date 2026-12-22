'use server'

import { isAdmin } from '@/lib/admin'
import { dbError } from '@/lib/errors'
import type { ActionResult } from '@/lib/result'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { continueRotation, generateAllocations } from '@/lib/weeks'
import type { Household, Year } from '@/types/db'
import { revalidatePath } from 'next/cache'

async function notifyAllUsers(
  supabase: Awaited<ReturnType<typeof createClient>>,
  houseId: string,
  message: string,
) {
  const { data: households } = await supabase.from('household').select('id').eq('house_id', houseId)

  if (!households) return

  const { data: profiles } = await supabase
    .from('profile')
    .select('id')
    .in(
      'household_id',
      households.map((h) => h.id),
    )

  if (!profiles) return

  await createServiceClient()
    .from('notification')
    .insert(
      profiles.map((p) => ({
        user_id: p.id,
        type: 'allocation_changed' as const,
        message,
        read: false,
      })),
    )
}

export async function createYear(year: number): Promise<ActionResult> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('email, household:household_id(house_id)')
    .eq('id', user.id)
    .single()
  if (!profile || !isAdmin(user)) return { error: 'Aðeins stjórnandi getur búið til ár' }
  const houseId = (profile.household as unknown as { house_id: string } | null)?.house_id
  if (!houseId) return { error: 'Heimili ekki fundið' }

  const { data: existing } = await supabase
    .from('year')
    .select('id')
    .eq('house_id', houseId)
    .eq('year', year)
    .maybeSingle()
  if (existing) return { error: `Árið ${year} er þegar til` }

  const [{ data: previous }, { data: households }] = await Promise.all([
    supabase
      .from('year')
      .select('*')
      .eq('house_id', houseId)
      .eq('year', year - 1)
      .maybeSingle(),
    supabase.from('household').select('*').eq('house_id', houseId),
  ])
  if (!households?.length) return { error: 'Fjölskyldur ekki fundnar' }

  const rotationOrder = previous
    ? continueRotation(previous as Year, households as Household[])
    : households.map((h) => h.id)

  const { data: created, error: yearErr } = await createServiceClient()
    .from('year')
    .insert({
      house_id: houseId,
      year,
      rotation_order: rotationOrder,
      spring_shared_week_number: null,
    })
    .select()
    .single()
  if (yearErr || !created) return dbError('createYear', yearErr)

  const allocations = generateAllocations(created as Year, households as Household[])
  const { error: allocErr } = await createServiceClient()
    .from('week_allocation')
    .insert(allocations)
  if (allocErr) {
    await createServiceClient().from('year').delete().eq('id', created.id)
    return dbError('createYear', allocErr)
  }

  await notifyAllUsers(supabase, houseId, `Dagatal ${year} er tilbúið`)

  revalidatePath('/dagatal')
  return { success: true }
}

export async function saveRotation(yearId: string, rotationOrder: string[]): Promise<ActionResult> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('email, household_id')
    .eq('id', user.id)
    .single()
  if (!profile || !isAdmin(user)) return { error: 'Aðeins stjórnandi getur breytt snúningsröð' }

  const { data: yearRecord } = await supabase.from('year').select('*').eq('id', yearId).single()
  if (!yearRecord) return { error: 'Ár ekki fundið' }

  const { data: households } = await supabase
    .from('household')
    .select('*')
    .eq('house_id', yearRecord.house_id)
  if (!households) return { error: 'Fjölskyldur ekki fundnar' }
  if (!sameOrder([...rotationOrder].sort(), households.map((h) => h.id).sort()))
    return { error: 'Ógild snúningsröð' }

  if (sameOrder(rotationOrder, yearRecord.rotation_order)) return { error: 'Röðin er óbreytt' }

  const typedHouseholds = households as Household[]
  // Re-chain later years so each still carries on from where the previous one ends
  const changed: Year[] = [{ ...(yearRecord as Year), rotation_order: rotationOrder }]
  for (;;) {
    const previous = changed[changed.length - 1]
    const { data: next, error } = await supabase
      .from('year')
      .select('*')
      .eq('house_id', yearRecord.house_id)
      .eq('year', previous.year + 1)
      .maybeSingle()
    if (error) return dbError('saveRotation', error)
    if (!next) break
    const order = continueRotation(previous, typedHouseholds)
    if (sameOrder(next.rotation_order, order)) break
    changed.push({ ...(next as Year), rotation_order: order })
  }

  const { error: saveErr } = await createServiceClient().rpc('replace_rotation', {
    p_years: changed.map((y) => ({
      id: y.id,
      rotation_order: y.rotation_order,
      weeks: generateAllocations(y, typedHouseholds),
    })),
    p_user: user.id,
  })
  if (saveErr) return dbError('saveRotation', saveErr)

  await notifyAllUsers(
    supabase,
    yearRecord.house_id,
    `Snúningsröð ${changed.map((y) => y.year).join(', ')} uppfærð`,
  )

  revalidatePath('/dagatal')
  return { success: true }
}

const sameOrder = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i])

export async function updateSpringWeek(
  yearId: string,
  weekNumber: number | null,
): Promise<ActionResult> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('email')
    .eq('id', user.id)
    .single()
  if (!profile || !isAdmin(user)) return { error: 'Aðeins stjórnandi getur stillt vorsviku' }

  const { data: yearRecord } = await supabase.from('year').select('*').eq('id', yearId).single()
  if (!yearRecord) return { error: 'Ár ekki fundið' }

  if (weekNumber !== null) {
    const { data: week } = await supabase
      .from('week_allocation')
      .select('type')
      .eq('year_id', yearId)
      .eq('week_number', weekNumber)
      .maybeSingle()
    if (!week) return { error: 'Vika ekki fundin' }
    if (week.type === 'shared_verslunarmannahelgi') {
      return { error: 'Verslunarmannahelgin er þegar sameiginleg' }
    }
  }

  const { error } = await createServiceClient().rpc('set_spring_week', {
    p_year: yearId,
    p_week: weekNumber,
    p_user: user.id,
  })
  if (error) return dbError('updateSpringWeek', error)

  revalidatePath('/dagatal')
  return { success: true }
}
