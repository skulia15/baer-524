import { beforeEach, describe, expect, it, vi } from 'vitest'

const cookieStore = { get: vi.fn(), delete: vi.fn() }
vi.mock('next/headers', () => ({ cookies: async () => cookieStore }))
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }))
vi.mock('@/lib/invite', () => ({ verifyInviteToken: vi.fn() }))

import { verifyInviteToken } from '@/lib/invite'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { HH, USER, world } from '@/test/world'
import type { NextRequest } from 'next/server'
import { GET } from './route'

const signOut = vi.fn()
const updateUser = vi.fn()

function setup(user: { id: string; email: string; user_metadata: Record<string, unknown> }) {
  const db = world()
  db.authEmails[user.id] = user.email
  db.tables.invite = [
    { id: 'inv-1', household_id: HH.B, expires_at: '2999-01-01T00:00:00Z', used_at: null },
  ]
  vi.mocked(createServiceClient).mockReturnValue(
    db.client('service') as unknown as ReturnType<typeof createServiceClient>,
  )
  vi.mocked(createClient).mockResolvedValue({
    auth: {
      exchangeCodeForSession: async () => ({ data: { user }, error: null }),
      signOut,
      updateUser,
    },
  } as unknown as Awaited<ReturnType<typeof createClient>>)
  return db
}

const visit = async (query: string) =>
  (await GET(new Request(`https://x.is/auth/callback?${query}`) as NextRequest)).headers.get(
    'location',
  )

const newcomer = { id: 'g-1', email: 'g@gmail.com', user_metadata: { full_name: 'Gunna' } }

describe('auth callback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    cookieStore.get.mockReturnValue(undefined)
    vi.mocked(verifyInviteToken).mockResolvedValue({ householdId: HH.B, inviteId: 'inv-1' })
  })

  it('lets a member in and drops the pending password reset', async () => {
    setup({ id: USER.headA, email: 'a@x.is', user_metadata: { needs_password_reset: true } })
    expect(await visit('code=c')).toBe('https://x.is/dagatal')
    expect(updateUser).toHaveBeenCalledWith({ data: { needs_password_reset: false } })
  })

  it('removes an account nobody invited', async () => {
    const db = setup(newcomer)
    expect(await visit('code=c')).toBe('https://x.is/login?error=no_access')
    expect(signOut).toHaveBeenCalled()
    expect(db.authEmails[newcomer.id]).toBeUndefined()
  })

  it('makes an invited account a member of the inviting household', async () => {
    const db = setup(newcomer)
    cookieStore.get.mockReturnValue({ value: 'token' })
    expect(await visit('code=c')).toBe('https://x.is/dagatal')
    expect(db.rows('profile').find((p) => p.id === newcomer.id)).toMatchObject({
      name: 'Gunna',
      email: 'g@gmail.com',
      household_id: HH.B,
      role: 'member',
    })
    expect(db.rows('invite')[0].used_by).toBe(newcomer.id)
  })

  it('removes the account when the invite was already used', async () => {
    const db = setup(newcomer)
    db.tables.invite[0].used_at = '2026-01-01T00:00:00Z'
    cookieStore.get.mockReturnValue({ value: 'token' })
    expect(await visit('code=c')).toBe('https://x.is/login?error=invite_invalid')
    expect(db.authEmails[newcomer.id]).toBeUndefined()
  })

  it('never deletes anyone when the profile lookup fails', async () => {
    const db = setup({ id: USER.headA, email: 'a@x.is', user_metadata: {} })
    db.failures['profile.select'] = 'timeout'
    expect(await visit('code=c')).toBe('https://x.is/login?error=auth_callback_failed')
    expect(db.authEmails[USER.headA]).toBe('a@x.is')
  })

  it('tells a cancelled sign-in from a failed one', async () => {
    setup(newcomer)
    expect(await visit('error=access_denied')).toBe('https://x.is/login?error=cancelled')
    expect(await visit('')).toBe('https://x.is/login?error=auth_callback_failed')
  })
})
