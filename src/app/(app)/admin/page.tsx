import type { ProfileWithHousehold } from '@/actions/admin'
import { isAdmin } from '@/lib/admin'
import { requireMember } from '@/lib/session'
import { createServiceClient } from '@/lib/supabase/service'
import type { Household } from '@/types/db'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminClient } from './admin-client'

export const metadata: Metadata = { title: 'Stjórnun' }

export default async function AdminPage() {
  const { supabase, user, profile } = await requireMember()
  if (!isAdmin(user)) redirect('/dagatal')

  const [profiles, households] = await Promise.all([
    createServiceClient()
      .from('profile')
      .select('*, household:household_id(id, name, color)')
      .order('name'),
    supabase.from('household').select('*').eq('house_id', profile.household.house_id).order('name'),
  ])
  const error = profiles.error ?? households.error
  if (error) throw new Error(`Could not load the admin page: ${error.message}`)

  return (
    <AdminClient
      currentUserId={user.id}
      profiles={profiles.data as ProfileWithHousehold[]}
      households={households.data as Household[]}
    />
  )
}
