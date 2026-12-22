import 'server-only'
import { isAdmin } from '@/lib/admin'
import type { CalendarWeek } from '@/lib/calendar'
import { yearFromParam } from '@/lib/rotation-year'
import { requireMember } from '@/lib/session'
import type { Household } from '@/types/db'
import { notFound } from 'next/navigation'

export type WeekPageProps = {
  params: Promise<{ weekNumber: string }>
  searchParams: Promise<{ ar?: string }>
}

/** The member and the week behind a `/dagatal/vika/[weekNumber]/…?ar=` page, or a 404 */
export async function loadWeek({ params, searchParams }: WeekPageProps) {
  const member = await requireMember()
  const { weekNumber } = await params
  if (!/^\d{1,2}$/.test(weekNumber)) notFound()
  const year = yearFromParam((await searchParams).ar)

  const { data, error } = await member.supabase
    .from('week_allocation')
    .select('*, household:household_id(*), y:year_id!inner(year)')
    .eq('y.year', year)
    .eq('week_number', Number(weekNumber))
    .maybeSingle()
  if (error) throw new Error(`Could not load week: ${error.message}`)
  if (!data) notFound()

  return {
    ...member,
    week: { ...data, year } as CalendarWeek & { household: Household | null },
    isOwn: data.household_id === member.profile.household_id,
    isShared: data.type !== 'household',
    /** Heads and the admin may release days and take them back */
    canRelease: member.profile.role === 'head' || isAdmin(member.user),
  }
}

export async function weekMetadata(title: string, { params }: WeekPageProps) {
  return { title: `${title} ${(await params).weekNumber}`.trim() }
}
