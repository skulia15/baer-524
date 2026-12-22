import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Household, Profile } from '@/types/db'
import { redirect } from 'next/navigation'
import { cache } from 'react'

/**
 * The signed-in member for a page. Sends visitors to login and accounts without a
 * profile to /auth/no-access. Throws on a database error, so a brief outage shows the
 * error page and never signs anyone out.
 */
export const requireMember = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data, error } = await supabase
    .from('profile')
    .select('*, household:household_id(*)')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw new Error(`Could not load profile: ${error.message}`)
  if (!data) redirect('/auth/no-access')

  return { supabase, user, profile: data as Profile & { household: Household } }
})
