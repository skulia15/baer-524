'use server'

import { isAdmin } from '@/lib/admin'
import { EMAIL_ERROR, MIN_PASSWORD, PASSWORD_ERROR, isEmail } from '@/lib/credentials'
import { deliverEmail, escapeHtml } from '@/lib/email'
import { authError, dbError } from '@/lib/errors'
import { PHONE_ERROR, normalizePhone } from '@/lib/phone'
import type { ActionResult } from '@/lib/result'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { Household, Profile } from '@/types/db'

async function verifyAdmin(): Promise<{ userId: string } | { error: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Notandi ekki innskráður' }

  if (!process.env.ADMIN_EMAIL) return { error: 'Admin ekki stilltur' }
  if (!isAdmin(user)) return { error: 'Ekki heimild' }

  return { userId: user.id }
}

export interface ProfileWithHousehold extends Profile {
  household: Household | null
}

export async function adminListUsers(): Promise<
  { data: ProfileWithHousehold[] } | { error: string }
> {
  const check = await verifyAdmin()
  if ('error' in check) return check

  const service = createServiceClient()
  const { data, error } = await service
    .from('profile')
    .select('*, household:household_id(id, name, color)')
    .order('name')

  if (error) return dbError('admin', error)
  return { data: (data ?? []) as ProfileWithHousehold[] }
}

export async function adminCreateUser(
  name: string,
  email: string,
  password: string,
  householdId: string,
  role: 'head' | 'member',
): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check
  const address = email.trim().toLowerCase()
  if (!name.trim()) return { error: 'Nafn vantar' }
  if (!isEmail(address)) return { error: EMAIL_ERROR }
  if (password.length < MIN_PASSWORD) return { error: PASSWORD_ERROR }

  const service = createServiceClient()

  const { data: authData, error: authErr } = await service.auth.admin.createUser({
    email: address,
    password,
    email_confirm: true,
  })
  if (authErr) return authError(authErr)

  const { error: profileErr } = await service.from('profile').insert({
    id: authData.user.id,
    email: address,
    name: name.trim(),
    household_id: householdId,
    role,
  })

  if (profileErr) {
    await service.auth.admin.deleteUser(authData.user.id)
    return dbError('adminCreateUser', profileErr)
  }

  return { success: true }
}

export async function adminUpdateEmail(userId: string, email: string): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check
  const address = email.trim().toLowerCase()
  if (!isEmail(address)) return { error: EMAIL_ERROR }

  const service = createServiceClient()

  // A database trigger copies the new email to the profile
  const { error: authErr } = await service.auth.admin.updateUserById(userId, {
    email: address,
    email_confirm: true,
  })
  if (authErr) return authError(authErr)

  return { success: true }
}

export async function adminUpdatePassword(userId: string, password: string): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check
  if (password.length < MIN_PASSWORD) return { error: PASSWORD_ERROR }

  const service = createServiceClient()
  const { error } = await service.auth.admin.updateUserById(userId, { password })
  if (error) return authError(error)

  return { success: true }
}

export async function adminUpdateHousehold(
  userId: string,
  householdId: string,
): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check

  const service = createServiceClient()
  const { error } = await service
    .from('profile')
    .update({ household_id: householdId })
    .eq('id', userId)
  if (error) return dbError('admin', error)

  return { success: true }
}

export async function adminUpdatePhone(userId: string, phone: string): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check

  const digits = normalizePhone(phone)
  if (digits === undefined) return { error: PHONE_ERROR }

  const service = createServiceClient()
  const { error } = await service.from('profile').update({ phone: digits }).eq('id', userId)
  if (error) return dbError('admin', error)

  return { success: true }
}

export async function adminSendTestEmail(): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check

  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profile')
    .select('email, name')
    .eq('id', check.userId)
    .single()

  if (!profile) return { error: 'Notandi ekki fundinn' }

  return deliverEmail(
    profile.email,
    'Resend prófun — Bær 524',
    `<p>Hæ ${escapeHtml(profile.name)},</p><p>Þetta er prófunarpóstur frá Bær 524. Resend virkar rétt!</p>`,
  )
}

export async function adminUpdateRole(
  userId: string,
  role: 'head' | 'member',
): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check

  const service = createServiceClient()
  const { error } = await service.from('profile').update({ role }).eq('id', userId)
  if (error) return dbError('admin', error)

  return { success: true }
}

export async function adminDeleteUser(userId: string): Promise<ActionResult> {
  const check = await verifyAdmin()
  if ('error' in check) return check

  if (userId === check.userId) return { error: 'Þú getur ekki eytt þér sjálfum' }

  const service = createServiceClient()
  const { error } = await service.auth.admin.deleteUser(userId)
  if (error) return dbError('adminDeleteUser', error)

  return { success: true }
}
