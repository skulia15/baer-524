import { formatRelativeTime } from '@/lib/dates'
import { type WeekRef, notificationHref } from '@/lib/notification-href'
import { type PendingItem, loadPending } from '@/lib/pending'
import { rows } from '@/lib/query'
import { requireMember } from '@/lib/session'
import type { Notification } from '@/types/db'
import { ChevronRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { MarkAllRead } from './mark-all-read'

export const metadata: Metadata = { title: 'Tilkynningar' }

export default async function TilkynningarPage() {
  const { supabase, user, profile } = await requireMember()
  const [notificationResult, { awaitingUs, awaitingOthers }] = await Promise.all([
    supabase
      .from('notification')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100),
    loadPending(supabase, profile.household_id),
  ])
  const notifications = rows(notificationResult) as Notification[]

  // Release notifications reference a week_allocation; resolve week number + year for links
  const weekIds = notifications
    .filter((n) => n.reference_type === 'week_allocation' && n.reference_id)
    .map((n) => n.reference_id as string)
  const weekRows = weekIds.length
    ? rows(
        await supabase
          .from('week_allocation')
          .select('id, week_number, year:year_id(year)')
          .in('id', weekIds),
      )
    : []
  const weeks = new Map<string, WeekRef>(
    weekRows.map((w) => [
      w.id,
      { week_number: w.week_number, year: (w.year as unknown as { year: number }).year },
    ]),
  )
  const isHead = profile.role === 'head'

  return (
    <div>
      <MarkAllRead />
      <div className="border-b border-stone-100 px-4 py-3">
        <h1 className="font-semibold text-stone-900">Tilkynningar</h1>
      </div>

      {awaitingUs.length > 0 && (
        <Section title={isHead ? 'Bíður þíns svars' : 'Bíður svars frá eiganda í þinni fjölskyldu'}>
          {awaitingUs.map((item) => (
            <PendingRow key={item.id} item={item} highlight={isHead} />
          ))}
        </Section>
      )}

      {awaitingOthers.length > 0 && (
        <Section title="Sent og bíður svars">
          {awaitingOthers.map((item) => (
            <PendingRow key={item.id} item={item} waitsFor={item.answers.name} />
          ))}
        </Section>
      )}

      <Section title={awaitingUs.length + awaitingOthers.length > 0 ? 'Allar tilkynningar' : null}>
        {notifications.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-stone-600">Engar tilkynningar</p>
        )}
        {notifications.map((n) => (
          <Link
            key={n.id}
            href={notificationHref(n, weeks)}
            className={`flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-stone-50 ${
              n.read ? '' : 'bg-green-50'
            }`}
          >
            <span
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? '' : 'bg-green-700'}`}
            />
            <span>
              <span
                className={`block text-sm ${n.read ? 'text-stone-700' : 'font-medium text-stone-900'}`}
              >
                {!n.read && <span className="sr-only">Ólesið: </span>}
                {n.message}
              </span>
              <span className="mt-0.5 block text-xs text-stone-600">
                {formatRelativeTime(n.created_at)}
              </span>
            </span>
          </Link>
        ))}
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string | null; children: ReactNode }) {
  return (
    <section className="border-b border-stone-100">
      {title && <h2 className="px-4 pb-1 pt-4 text-sm font-semibold text-stone-700">{title}</h2>}
      <div className="divide-y divide-stone-100">{children}</div>
    </section>
  )
}

function PendingRow({
  item,
  highlight = false,
  waitsFor,
}: { item: PendingItem; highlight?: boolean; waitsFor?: string }) {
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 px-4 py-3 transition-colors ${
        highlight ? 'bg-amber-50 hover:bg-amber-100' : 'hover:bg-stone-50'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-medium text-stone-900">{item.title}</span>
        <span className="block text-sm text-stone-700">{item.days}</span>
        <span className="block text-xs text-stone-600">
          {waitsFor && `Bíður svars: ${waitsFor} · `}
          {formatRelativeTime(item.createdAt)}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-stone-600" />
    </Link>
  )
}
