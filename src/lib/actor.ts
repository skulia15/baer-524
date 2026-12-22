import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { User } from '@supabase/supabase-js'

export type Actor = {
  user: User
  supabase: Awaited<ReturnType<typeof createClient>>
  profile: { role: 'head' | 'member'; household_id: string }
}

/** The signed-in member behind a server action, or the error to return */
export async function getActor(): Promise<Actor | { error: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { data: profile } = await supabase
    .from('profile')
    .select('role, household_id')
    .eq('id', user.id)
    .single()
  if (!profile) return { error: 'Prófíll ekki fundinn' }
  return { user, supabase, profile }
}
