'use server'

import { dbError } from '@/lib/errors'
import type { ActionResult } from '@/lib/result'
import { createClient } from '@/lib/supabase/server'

export async function addShoppingItem(name: string): Promise<ActionResult> {
  const trimmed = name.trim()
  if (!trimmed) return { error: 'Skrifaðu hvað vantar' }
  if (trimmed.length > 100) return { error: 'Heitið má mest vera 100 stafir' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('household_id, household:household_id(house_id)')
    .eq('id', user.id)
    .single()
  if (!profile) return { error: 'Prófíll ekki fundinn' }

  const household = profile.household as unknown as { house_id: string } | null
  if (!household) return { error: 'Heimili ekki fundið' }

  const { error } = await supabase.from('shopping_item').insert({
    house_id: household.house_id,
    name: trimmed,
    reported_by_household_id: profile.household_id as string,
    created_by: user.id,
  })
  if (error) return dbError('shopping', error)

  await supabase.from('shopping_item_log').insert({
    house_id: household.house_id,
    action: 'added',
    item_name: trimmed,
    household_id: profile.household_id as string,
    created_by: user.id,
  })

  return { success: true }
}

export async function markAsBought(id: string): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('household_id, household:household_id(house_id)')
    .eq('id', user.id)
    .single()
  if (!profile) return { error: 'Prófíll ekki fundinn' }

  const household = profile.household as unknown as { house_id: string } | null
  if (!household) return { error: 'Heimili ekki fundið' }

  const { data: item } = await supabase.from('shopping_item').select('name').eq('id', id).single()

  const { error } = await supabase
    .from('shopping_item')
    .update({
      bought_at: new Date().toISOString(),
      bought_by_household_id: profile.household_id as string,
      bought_by: user.id,
    })
    .eq('id', id)
  if (error) return dbError('shopping', error)

  if (item) {
    await supabase.from('shopping_item_log').insert({
      house_id: household.house_id,
      action: 'bought',
      item_name: item.name,
      household_id: profile.household_id as string,
      created_by: user.id,
    })
  }

  return { success: true }
}

export async function unmarkAsBought(id: string): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: item } = await supabase
    .from('shopping_item')
    .select('name, house_id')
    .eq('id', id)
    .single()

  const { error } = await supabase
    .from('shopping_item')
    .update({ bought_at: null, bought_by_household_id: null, bought_by: null })
    .eq('id', id)
  if (error) return dbError('shopping', error)

  if (item) {
    const { data: logEntry } = await supabase
      .from('shopping_item_log')
      .select('id')
      .eq('house_id', item.house_id)
      .eq('action', 'bought')
      .eq('item_name', item.name)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
    if (logEntry) {
      await supabase.from('shopping_item_log').delete().eq('id', logEntry.id)
    }
  }

  return { success: true }
}

export async function deleteShoppingItem(id: string): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('household_id, household:household_id(house_id)')
    .eq('id', user.id)
    .single()
  if (!profile) return { error: 'Prófíll ekki fundinn' }

  const household = profile.household as unknown as { house_id: string } | null
  if (!household) return { error: 'Heimili ekki fundið' }

  const { data: deleted, error } = await supabase
    .from('shopping_item')
    .delete()
    .eq('id', id)
    .select('name')
  const item = deleted?.[0]
  if (error) return dbError('shopping', error)

  if (item) {
    await supabase.from('shopping_item_log').insert({
      house_id: household.house_id,
      action: 'deleted',
      item_name: item.name,
      household_id: profile.household_id as string,
      created_by: user.id,
    })
  }

  return { success: true }
}
