import { CALLBACK_PATH, INVITE_COOKIE, NEXT_COOKIE, safeNext } from '@/lib/sign-in'
import { redeemInvite } from '@/lib/redeem-invite'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const loginError = (error: string) => NextResponse.redirect(`${origin}/login?error=${error}`)

  const cookieStore = await cookies()
  const inviteToken = cookieStore.get(INVITE_COOKIE)?.value
  const next = safeNext(cookieStore.get(NEXT_COOKIE)?.value)
  cookieStore.delete({ name: NEXT_COOKIE, path: CALLBACK_PATH })
  if (inviteToken) cookieStore.delete({ name: INVITE_COOKIE, path: CALLBACK_PATH })

  if (!code) {
    return loginError(
      searchParams.get('error') === 'access_denied' ? 'cancelled' : 'auth_callback_failed',
    )
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return loginError('auth_callback_failed')
  const { user } = data

  const service = createServiceClient()
  const { data: profile, error: profileErr } = await service
    .from('profile')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (profileErr) {
    await supabase.auth.signOut({ scope: 'local' })
    return loginError('auth_callback_failed')
  }

  if (!profile) {
    // Supabase creates an auth user for anyone with a Google account. Only an invite makes
    // them a member; otherwise remove the user so the email can still be invited later.
    const { full_name, name } = user.user_metadata
    const email = user.email ?? ''
    const joined = inviteToken
      ? await redeemInvite(inviteToken, async () => ({
          id: user.id,
          email,
          name: full_name || name || email,
        }))
      : null
    if (!joined || 'error' in joined) {
      await supabase.auth.signOut({ scope: 'local' })
      const { error: deleteErr } = await service.auth.admin.deleteUser(user.id)
      if (deleteErr) console.error('Could not delete auth user without profile', deleteErr)
      return loginError(inviteToken ? 'invite_invalid' : 'no_access')
    }
  }

  // Signing in with Google means no password is needed
  if (user.user_metadata.needs_password_reset) {
    await supabase.auth.updateUser({ data: { needs_password_reset: false } })
  }

  return NextResponse.redirect(`${origin}${next}`)
}
