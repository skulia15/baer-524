import { isAdmin } from '@/lib/admin'
import { yearFromParam } from '@/lib/rotation-year'
import { requireMember } from '@/lib/session'
import type { Household, Year } from '@/types/db'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { UppsetningClient } from './uppsetning-client'

export const metadata: Metadata = { title: 'Uppsetning árs' }

export default async function UppsetningPage({
  searchParams,
}: { searchParams: Promise<{ ar?: string }> }) {
  const { supabase, user, profile } = await requireMember()
  if (!isAdmin(user)) redirect('/stillingar')
  const year = yearFromParam((await searchParams).ar)

  const houseId = profile.household.house_id
  const [years, households] = await Promise.all([
    supabase.from('year').select('*').eq('house_id', houseId).order('year'),
    supabase.from('household').select('*').eq('house_id', houseId),
  ])
  const error = years.error ?? households.error
  if (error) throw new Error(`Could not load the year setup: ${error.message}`)

  return (
    <UppsetningClient
      key={year}
      year={year}
      years={years.data as Year[]}
      households={households.data as Household[]}
    />
  )
}
