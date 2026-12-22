import 'server-only'
import { dbError } from '@/lib/errors'
import { verifyInviteToken } from '@/lib/invite'
import { createServiceClient } from '@/lib/supabase/service'

type NewMember = { id: string; email: string; name: string }

// Uses up an invite and gives the auth user from `getUser` a profile in its household.
// On failure the invite can be used again and that auth user is deleted, because an
// auth user without a profile would block the email from signing up later.
export async function redeemInvite(
  token: string,
  getUser: () => Promise<NewMember | { error: string }>,
): Promise<{ success: true } | { error: string }> {
  const payload = await verifyInviteToken(token)
  if (!payload) return { error: 'Ógildur eða útrunninn boðshlekkur' }

  const service = createServiceClient()

  const { data: household } = await service
    .from('household')
    .select('id')
    .eq('id', payload.householdId)
    .single()
  if (!household) return { error: 'Ógildur boðshlekkur' }

  // Claim the invite atomically: only one sign-up can flip used_at from null
  const now = new Date().toISOString()
  const { data: claimed } = await service
    .from('invite')
    .update({ used_at: now })
    .eq('id', payload.inviteId)
    .eq('household_id', payload.householdId)
    .is('used_at', null)
    .gt('expires_at', now)
    .select('id')
  if (!claimed?.length) return { error: 'Boðshlekkur hefur þegar verið notaður eða er útrunninn' }
  const releaseInvite = () =>
    service.from('invite').update({ used_at: null }).eq('id', payload.inviteId)

  const user = await getUser()
  if ('error' in user) {
    await releaseInvite()
    return user
  }

  const { error: profileErr } = await service.from('profile').insert({
    id: user.id,
    email: user.email,
    name: user.name,
    household_id: payload.householdId,
    role: 'member',
  })
  if (profileErr) {
    await service.auth.admin.deleteUser(user.id)
    await releaseInvite()
    return dbError('redeemInvite', profileErr)
  }

  await service.from('invite').update({ used_by: user.id }).eq('id', payload.inviteId)
  return { success: true }
}

/** The family an unused invite leads to, or null when the link no longer works */
export async function invitedTo(token: string): Promise<string | null> {
  const payload = await verifyInviteToken(token)
  if (!payload) return null
  const { data, error } = await createServiceClient()
    .from('invite')
    .select('household:household_id(name)')
    .eq('id', payload.inviteId)
    .eq('household_id', payload.householdId)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()
  if (error) throw new Error(`Could not load invite: ${error.message}`)
  return (data?.household as unknown as { name: string } | null)?.name ?? null
}
