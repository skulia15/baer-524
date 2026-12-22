'use server'

import { dbError } from '@/lib/errors'
import type { ActionResult } from '@/lib/result'
import { createClient } from '@/lib/supabase/server'

export async function markRead(notificationId: string): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { error } = await supabase
    .from('notification')
    .update({ read: true })
    .eq('id', notificationId)
    .eq('user_id', user.id)

  if (error) return dbError('markRead', error)
  return { success: true }
}

export async function markAllRead(): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Ekki innskráður' }

  const { error } = await supabase
    .from('notification')
    .update({ read: true })
    .eq('user_id', user.id)
    .eq('read', false)

  if (error) return dbError('markRead', error)
  return { success: true }
}
