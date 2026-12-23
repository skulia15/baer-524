import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }))
vi.mock('@/lib/email', async (original) => ({
  ...(await original<typeof import('@/lib/email')>()),
  sendEmail: vi.fn(),
}))

import { sendEmail } from '@/lib/email'
import { useDb } from '@/test/use-db'
import { HH, USER, WEEK, WEEK10_DAYS, world } from '@/test/world'
import { sendStayReminders } from './stay-reminders'

// Today is 1 March 2026: week 10 (A) starts in 4 days and week 11 (B) in 11
beforeEach(() => {
  vi.mocked(sendEmail).mockClear()
  process.env.NEXT_PUBLIC_APP_URL = 'https://baer.test'
  vi.stubEnv('FAMILY_EMAILS', 'on')
})

it('reminds the heads of the family whose week is coming up, once', async () => {
  const db = useDb(world())

  await sendStayReminders()
  await sendStayReminders()

  expect(db.rows('notification')).toMatchObject([
    { user_id: USER.headA, type: 'stay_reminder', reference_id: WEEK.a10 },
  ])
  expect(vi.mocked(sendEmail).mock.calls).toEqual([
    [
      ['a@x.is'],
      'Vikan ykkar í Bæ nálgast',
      expect.stringContaining('href="https://baer.test/dagatal/vika/10?ar=2026"'),
    ],
  ])
})

it('goes to the admin alone in a trial, and still reaches the family afterwards', async () => {
  vi.stubEnv('FAMILY_EMAILS', '')
  vi.stubEnv('ADMIN_EMAIL', 'c@x.is')
  const db = useDb(world())

  await sendStayReminders()
  await sendStayReminders()
  expect(vi.mocked(sendEmail).mock.calls).toEqual([
    [['c@x.is'], '[Prufa] Vikan ykkar í Bæ nálgast', expect.stringContaining('a@x.is')],
  ])
  expect(db.rows('notification').map((n) => n.user_id)).toEqual([USER.headC])

  vi.stubEnv('FAMILY_EMAILS', 'on')
  await sendStayReminders()
  expect(vi.mocked(sendEmail).mock.lastCall?.[0]).toEqual(['a@x.is'])
})

it('sends no email when the reminder could not be saved', async () => {
  const db = useDb(world())
  db.failures['notification.insert'] = 'duplicate key'
  await sendStayReminders()
  expect(sendEmail).not.toHaveBeenCalled()
})

it('leaves families alone that confirmed a day or gave up the whole week', async () => {
  const db = useDb(world())
  db.tables.day_plan = [{ week_allocation_id: WEEK.a10, date: WEEK10_DAYS[0], household_id: HH.A }]
  await sendStayReminders()

  db.tables.day_plan = []
  db.tables.day_release = WEEK10_DAYS.map((date) => ({
    week_allocation_id: WEEK.a10,
    date,
    status: 'released',
  }))
  await sendStayReminders()
  expect(sendEmail).not.toHaveBeenCalled()

  db.tables.day_release.pop()
  await sendStayReminders()
  expect(sendEmail).toHaveBeenCalledOnce()
})

it('never reminds about shared weeks', async () => {
  useDb(world())
  vi.setSystemTime(new Date('2026-03-25T09:00:00Z')) // the day before week 13
  await sendStayReminders()
  expect(sendEmail).not.toHaveBeenCalled()
})
