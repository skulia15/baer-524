'use server'

import { EMAIL_ERROR, MIN_PASSWORD, PASSWORD_ERROR, isEmail } from '@/lib/credentials'
import { appUrl, deliverEmail } from '@/lib/email'
import { authError, dbError } from '@/lib/errors'
import { PHONE_ERROR, normalizePhone } from '@/lib/phone'
import { redeemInvite } from '@/lib/redeem-invite'
import type { ActionResult } from '@/lib/result'
import { CALLBACK_PATH, INVITE_COOKIE, NEXT_COOKIE } from '@/lib/sign-in'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

export async function login(email: string, password: string): Promise<ActionResult> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return authError(error)
  return { success: true }
}

// Returns the Google page to send the browser to. Google sends it back to /auth/callback,
// which decides whether the account may enter.
export async function startGoogleSignIn({
  inviteToken,
  next,
}: { inviteToken?: string; next?: string } = {}): Promise<{ url: string } | { error: string }> {
  // Supabase only redirects to allow-listed URLs, so a forged Origin leads nowhere
  const origin = (await headers()).get('origin')
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback`,
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error || !data.url) return { error: 'Innskráning með Google tókst ekki. Reyndu aftur.' }

  const cookieStore = await cookies()
  for (const [name, value] of [
    [INVITE_COOKIE, inviteToken],
    [NEXT_COOKIE, next],
  ] as const) {
    if (value) {
      cookieStore.set(name, value, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: CALLBACK_PATH,
        maxAge: 15 * 60,
      })
    } else {
      cookieStore.delete({ name, path: CALLBACK_PATH })
    }
  }
  return { url: data.url }
}

/**
 * Emails a link to choose a new password. An unregistered email also gets a success, so
 * this does not tell strangers who is a member.
 */
export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const address = email.trim().toLowerCase()
  if (!isEmail(address)) return { error: EMAIL_ERROR }

  const service = createServiceClient()
  const { data: profile } = await service
    .from('profile')
    .select('id')
    .eq('email', address)
    .maybeSingle()
  if (!profile) return { success: true }

  // One email a minute, so nobody can flood a member's inbox
  const { data: account } = await service.auth.admin.getUserById(profile.id)
  const lastSent = Date.parse(account.user?.recovery_sent_at ?? '')
  if (Date.now() - lastSent < 60_000) return { success: true }

  // Sent through our own mail service: Supabase's built-in one only delivers to its own team.
  // The token is used up when the form is submitted, so mail scanners opening the link do no harm.
  const { data, error } = await service.auth.admin.generateLink({
    type: 'recovery',
    email: address,
  })
  if (error) return dbError('requestPasswordReset', error)
  const link = appUrl(`/set-password?token=${data.properties.hashed_token}`)
  const sent = await deliverEmail(
    address,
    'Nýtt lykilorð — Bær 524',
    `<p>Smelltu á hlekkinn til að velja nýtt lykilorð að Bær 524:</p><p><a href="${link}">Velja nýtt lykilorð</a></p><p>Hlekkurinn gildir í eina klukkustund. Ef þú baðst ekki um þetta máttu hunsa póstinn.</p>`,
  )
  return sent.error ? { error: 'Ekki tókst að senda póst. Reyndu aftur síðar.' } : sent
}

/**
 * Sets the password of the signed-in user, or of the owner of `resetToken` from a reset
 * email. `signedIn` tells the form its token is used up but a retry will still work.
 */
export async function setPassword(
  newPassword: string,
  resetToken?: string,
): Promise<{ error: string; signedIn?: boolean }> {
  if (newPassword.length < MIN_PASSWORD) return { error: PASSWORD_ERROR }
  const supabase = await createClient()

  if (resetToken) {
    const { error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: resetToken })
    if (error) return { error: 'Hlekkurinn er útrunninn eða hefur verið notaður. Biddu um nýjan.' }
  } else {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { error: 'Notandi ekki innskráður' }
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
    data: { needs_password_reset: false },
  })
  if (error) return { ...authError(error), signedIn: true }

  redirect('/dagatal')
}

export async function signupViaInvite(
  token: string,
  name: string,
  email: string,
  password: string,
): Promise<{ error: string }> {
  const address = email.trim().toLowerCase()
  if (!name.trim()) return { error: 'Skrifaðu nafnið þitt' }
  if (!isEmail(address)) return { error: EMAIL_ERROR }
  if (password.length < MIN_PASSWORD) return { error: PASSWORD_ERROR }

  const result = await redeemInvite(token, async () => {
    const { data, error } = await createServiceClient().auth.admin.createUser({
      email: address,
      password,
      email_confirm: true,
    })
    if (error) return authError(error)
    return { id: data.user.id, email: address, name: name.trim() }
  })
  if ('error' in result) return result

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: address, password })
  redirect(error ? '/login' : '/dagatal')
}

export async function updatePhone(phone: string): Promise<ActionResult> {
  const supabase = await createClient()
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser()
  if (userErr || !user) return { error: 'Notandi ekki innskráður' }

  const digits = normalizePhone(phone)
  if (digits === undefined) return { error: PHONE_ERROR }

  const { error } = await supabase.from('profile').update({ phone: digits }).eq('id', user.id)
  if (error) return dbError('updatePhone', error)

  return { success: true }
}

export async function changePassword(newPassword: string): Promise<ActionResult> {
  if (newPassword.length < MIN_PASSWORD) return { error: PASSWORD_ERROR }
  const supabase = await createClient()
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser()
  if (userErr || !user) return { error: 'Notandi ekki innskráður' }

  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) return authError(error)

  return { success: true }
}

export async function logout() {
  const supabase = await createClient()
  // Cookie is cleared locally regardless of server-side error
  await supabase.auth.signOut()
  redirect('/login')
}
