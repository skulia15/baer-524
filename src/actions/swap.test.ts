import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }))
vi.mock('@/lib/email', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/email')>()),
  sendEmail: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'
import { useDb } from '@/test/use-db'
import { HH, USER, WEEK, WEEK10_DAYS, WEEK11_DAYS, world } from '@/test/world'
import { approveSwap, cancelSwap, createSwap, declineSwap } from './swap'

type MockSupabase = ReturnType<typeof createClient> extends Promise<infer T> ? T : never

function pendingSwap(daysA: string[], daysB: string[]) {
  return {
    id: 'swap-1',
    year_id: 'yr-2026',
    household_a_id: HH.A,
    allocation_a_id: WEEK.a10,
    days_a: daysA,
    household_b_id: HH.B,
    allocation_b_id: WEEK.b11,
    days_b: daysB,
    status: 'pending_other_head',
    created_by: USER.headA,
  }
}

function mockUnauthenticated() {
  const supabase = {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
    from: vi.fn(),
  }
  vi.mocked(createClient).mockResolvedValue(supabase as unknown as MockSupabase)
  return supabase
}

function mockAsRole(role: 'head' | 'member', householdId = 'hh-1') {
  let profileFetched = false
  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null }),
    },
    from: vi.fn().mockImplementation(() => {
      const chain: Record<string, unknown> = {}
      const methods = ['select', 'eq', 'neq', 'in', 'update', 'insert', 'order']
      for (const m of methods) chain[m] = vi.fn().mockReturnValue(chain)
      chain['single'] = vi.fn().mockImplementation(() => {
        if (!profileFetched) {
          profileFetched = true
          return Promise.resolve({ data: { role, household_id: householdId }, error: null })
        }
        return Promise.resolve({ data: null, error: null })
      })
      return chain
    }),
  }
  vi.mocked(createClient).mockResolvedValue(supabase as unknown as MockSupabase)
  return supabase
}

describe('createSwap', () => {
  it('returns error if not authenticated', async () => {
    mockUnauthenticated()
    const result = await createSwap('alloc-a', ['2026-01-01'], 'alloc-b', ['2026-01-08'])
    expect(result.error).toBe('Ekki innskráður')
  })

  it('returns error if profile not found', async () => {
    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null }),
      },
      from: vi.fn().mockImplementation(() => {
        const chain: Record<string, unknown> = {}
        const methods = ['select', 'eq', 'insert', 'in', 'update']
        for (const m of methods) chain[m] = vi.fn().mockReturnValue(chain)
        chain['single'] = vi.fn().mockResolvedValue({ data: null, error: null })
        return chain
      }),
    }
    vi.mocked(createClient).mockResolvedValue(supabase as unknown as MockSupabase)
    const result = await createSwap('alloc-a', ['2026-01-01'], 'alloc-b', ['2026-01-08'])
    expect(result.error).toBe('Prófíll ekki fundinn')
  })
})

describe('approveSwap', () => {
  it('returns error if not authenticated', async () => {
    mockUnauthenticated()
    const result = await approveSwap('swap-1')
    expect(result.error).toBe('Ekki innskráður')
  })

  it('returns error if user is not a head', async () => {
    mockAsRole('member')
    const result = await approveSwap('swap-1')
    expect(result.error).toBe('Aðeins eigendur geta samþykkt')
  })
})

describe('declineSwap', () => {
  it('returns error if not authenticated', async () => {
    mockUnauthenticated()
    const result = await declineSwap('swap-1', 'reason')
    expect(result.error).toBe('Ekki innskráður')
  })

  it('returns error if user is not a head', async () => {
    mockAsRole('member')
    const result = await declineSwap('swap-1')
    expect(result.error).toBe('Aðeins eigendur geta hafnað')
  })
})

describe('cancelSwap', () => {
  it('returns error if not authenticated', async () => {
    mockUnauthenticated()
    const result = await cancelSwap('swap-1')
    expect(result.error).toBe('Ekki innskráður')
  })
})

describe('approveSwap — final approval by other head', () => {
  it('tells the sender once the swap has gone through', async () => {
    const db = useDb(world(USER.headB))
    db.tables.swap_proposal = [pendingSwap(WEEK10_DAYS, WEEK11_DAYS)]

    expect(await approveSwap('swap-1')).toEqual({ success: true })
    expect(db.rpcCalls).toEqual([
      { name: 'approve_swap', args: { p_swap: 'swap-1', p_household: HH.B } },
    ])
    expect(db.rows('notification')).toMatchObject([
      { user_id: USER.headA, type: 'swap_resolved', reference_id: 'swap-1' },
    ])
  })

  it('reports a refused swap and notifies nobody', async () => {
    const db = useDb(world(USER.headB))
    db.tables.swap_proposal = [pendingSwap(WEEK10_DAYS, WEEK11_DAYS)]
    db.rpcResults.approve_swap = { status: 'week_moved' }

    expect((await approveSwap('swap-1')).error).toContain('skipt um eiganda')
    expect(db.rows('notification')).toHaveLength(0)
  })
})

describe('createSwap — validation', () => {
  it('rejects days outside the offered week', async () => {
    const db = useDb(world(USER.headA))

    const result = await createSwap(WEEK.a10, [WEEK11_DAYS[0]], WEEK.b11, [WEEK11_DAYS[1]])

    expect(result.error).toBe('Dagar verða að vera innan viðkomandi viku')
    expect(db.rows('swap_proposal')).toHaveLength(0)
  })

  it('rejects past days and days someone else already has', async () => {
    const db = useDb(world(USER.headA))
    db.tables.day_release = [
      { id: 'c', week_allocation_id: WEEK.b11, date: WEEK11_DAYS[0], status: 'claimed' },
    ]
    const swap = (a: string, b: string) => createSwap(WEEK.a10, [a], WEEK.b11, [b])

    expect((await swap(WEEK10_DAYS[0], WEEK11_DAYS[0])).error).toContain('þegar teknir')
    vi.setSystemTime(new Date('2026-03-07T12:00:00Z'))
    expect((await swap(WEEK10_DAYS[0], WEEK11_DAYS[1])).error).toContain('liðnum')
    expect(await swap(WEEK10_DAYS[2], WEEK11_DAYS[1])).toEqual({ success: true })
  })

  it('rejects shared weeks, even when they have an owner', async () => {
    const db = useDb(world(USER.headA))
    Object.assign(db.rows('week_allocation').find((w) => w.id === WEEK.b11) ?? {}, {
      type: 'shared_spring',
    })
    const result = await createSwap(WEEK.a10, [WEEK10_DAYS[0]], WEEK.b11, [WEEK11_DAYS[0]])
    expect(result.error).toContain('sameiginlegum')
  })

  it('rejects swapping with a week that has no other owning household', async () => {
    const db = useDb(world(USER.headA))
    const weekB = db.rows('week_allocation').find((w) => w.id === WEEK.b11)
    Object.assign(weekB ?? {}, { type: 'shared_spring', household_id: null })

    const result = await createSwap(WEEK.a10, [WEEK10_DAYS[0]], WEEK.b11, [WEEK11_DAYS[0]])

    expect(result.error).toBe('Veldu viku annarrar fjölskyldu')
    expect(db.rows('swap_proposal')).toHaveLength(0)
  })
})

describe('declineSwap — already resolved', () => {
  it('does not change status or notify when the swap is no longer pending', async () => {
    const db = useDb(world(USER.headB))
    db.tables.swap_proposal = [
      { ...pendingSwap([WEEK10_DAYS[0]], [WEEK11_DAYS[0]]), status: 'cancelled' },
    ]

    const result = await declineSwap('swap-1')

    expect(result.error).toBe('Tillaga er ekki í bíðstöðu')
    expect(db.rows('swap_proposal')[0].status).toBe('cancelled')
    expect(db.rows('notification')).toHaveLength(0)
  })
})
