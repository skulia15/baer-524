import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }))

import { useDb } from '@/test/use-db'
import { HH, USER, YEAR_ID, world } from '@/test/world'
import { createYear, saveRotation } from './year'

beforeEach(() => {
  process.env.ADMIN_EMAIL = 'a@x.is' // headA
})

describe('createYear', () => {
  it('creates the next year with the rotation continuing where the previous year ended', async () => {
    const db = useDb(world(USER.headA))

    const result = await createYear(2027)

    expect(result).toEqual({ success: true })
    const y2027 = db.rows('year').find((y) => y.year === 2027)
    // 2026 has 52 owned weeks (Verslunarmannahelgi has no owner) with rotation A,B,C:
    // the last owned week is A's, so 2027 starts with B
    expect(y2027).toMatchObject({ house_id: 'house-1', rotation_order: [HH.B, HH.C, HH.A] })
    const weeks = db.rows('week_allocation').filter((w) => w.year_id === y2027?.id)
    expect(weeks).toHaveLength(52)
    expect(weeks[0]).toMatchObject({ week_number: 1, week_start: '2027-01-07', household_id: HH.B })
  })

  it('refuses when the year already exists', async () => {
    const db = useDb(world(USER.headA))

    const result = await createYear(2026)

    expect(result.error).toBe('Árið 2026 er þegar til')
    expect(db.rows('year')).toHaveLength(1)
  })

  it('ignores a profile email edited to match the admin (auth email decides)', async () => {
    const db = useDb(world(USER.headB))
    const headB = db.rows('profile').find((p) => p.id === USER.headB)
    Object.assign(headB ?? {}, { email: 'a@x.is' })

    const result = await createYear(2027)

    expect(result.error).toBe('Aðeins stjórnandi getur búið til ár')
    expect(db.rows('year')).toHaveLength(1)
  })

  it('is admin-only', async () => {
    const db = useDb(world(USER.headB))

    const result = await createYear(2027)

    expect(result.error).toBe('Aðeins stjórnandi getur búið til ár')
    expect(db.rows('year')).toHaveLength(1)
  })
})

describe('saveRotation', () => {
  it('re-chains later years so they carry on from the changed year', async () => {
    const db = useDb(world(USER.headA))
    await createYear(2027)
    await createYear(2028)

    // 2026 has 52 owned weeks; with C,A,B the last owned week is C's, so 2027 starts with A
    const result = await saveRotation(YEAR_ID, [HH.C, HH.A, HH.B])

    expect(result).toEqual({ success: true })
    const order = (year: number) => db.rows('year').find((y) => y.year === year)?.rotation_order
    expect(order(2026)).toEqual([HH.C, HH.A, HH.B])
    expect(order(2027)).toEqual([HH.A, HH.B, HH.C])
    // 2027 has 51 owned weeks: with A,B,C it ends on C, so 2028 starts with A
    expect(order(2028)).toEqual([HH.A, HH.B, HH.C])
    const y2027 = db.rows('year').find((y) => y.year === 2027)
    const firstWeek = db
      .rows('week_allocation')
      .find((w) => w.year_id === y2027?.id && w.week_number === 1)
    expect(firstWeek?.household_id).toBe(HH.A)
  })

  it('rejects an order that is not a permutation of the households', async () => {
    const db = useDb(world(USER.headA))

    const result = await saveRotation(YEAR_ID, [HH.A, HH.A, HH.B])

    expect(result.error).toBe('Ógild snúningsröð')
    expect(db.rows('year')[0].rotation_order).toEqual([HH.A, HH.B, HH.C])
  })
})
