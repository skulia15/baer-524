import { requireMember } from '@/lib/session'
import { createServiceClient } from '@/lib/supabase/service'
import { ShoppingCart } from 'lucide-react'
import type { Metadata } from 'next'
import { ShoppingListClient } from './shopping-list-client'

export const metadata: Metadata = { title: 'Innkaupalisti' }

export default async function InnkaupPage() {
  const { supabase, profile } = await requireMember()
  const houseId = profile.household.house_id

  const [items, log, profiles] = await Promise.all([
    supabase
      .from('shopping_item')
      .select('*')
      .eq('house_id', houseId)
      .order('created_at', { ascending: false }),
    supabase
      .from('shopping_item_log')
      .select('*')
      .eq('house_id', houseId)
      .order('created_at', { ascending: false })
      .limit(30),
    createServiceClient()
      .from('profile')
      .select('id, name, household:household_id!inner(house_id)')
      .eq('household.house_id', houseId),
  ])
  const error = items.error ?? log.error ?? profiles.error
  if (error) throw new Error(`Could not load the shopping list: ${error.message}`)

  const names = new Map(profiles.data?.map((p) => [p.id as string, p.name as string]))

  const typedItems = (items.data ?? []).map((item) => ({
    id: item.id as string,
    name: item.name as string,
    bought_at: item.bought_at as string | null,
    reported_by_name: names.get(item.created_by) ?? null,
    bought_by_name: names.get(item.bought_by) ?? null,
  }))

  const typedLog = (log.data ?? []).map((entry) => ({
    id: entry.id as string,
    action: entry.action as 'added' | 'bought' | 'deleted',
    item_name: entry.item_name as string,
    created_at: entry.created_at as string,
    user_name: names.get(entry.created_by) ?? null,
  }))

  const pendingCount = typedItems.filter((i) => !i.bought_at).length

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-3">
        <ShoppingCart className="h-5 w-5 text-stone-500" aria-hidden="true" />
        <h1 className="font-semibold text-stone-900">Innkaupalisti</h1>
        {pendingCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-green-700 px-1.5 text-xs font-bold text-white">
            {pendingCount}
            <span className="sr-only"> á lista</span>
          </span>
        )}
      </div>
      <ShoppingListClient items={typedItems} log={typedLog} />
    </div>
  )
}
