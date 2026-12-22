import { CalendarBackLink } from '@/components/calendar/calendar-back-link'
import { formatDays } from '@/lib/booking-text'
import { type CalendarWeek, SHARED_WEEK_NAMES } from '@/lib/calendar'
import { FREE_CLASS, getHouseholdStyle } from '@/lib/colors'
import { formatDay, formatWeekRange } from '@/lib/dates'
import { weekHref } from '@/lib/rotation-year'
import type { DayPlan, DayRelease, Household } from '@/types/db'
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Clock,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { RetractDayButton } from './retract-day-button'

/** A request or swap from our family that still waits for an answer */
export type SentItem = {
  href: string
  type: 'request' | 'swap'
  byMe: boolean
  days: string[]
  /** Household that answers; null when it is our own head */
  answers: string | null
}

type WeekLink = { href: string; label: string } | null

interface WeekDetailViewProps {
  week: CalendarWeek & { household: Household | null }
  days: string[]
  today: string
  releases: DayRelease[]
  plans: DayPlan[]
  /** The reader's household */
  householdId: string
  isOwn: boolean
  canRelease: boolean
  prev: WeekLink
  next: WeekLink
  dayTransfers: Record<string, { from: Household; to: Household; type: 'swap' | 'request' }>
  households: Map<string, Household>
  sent: SentItem[]
  /** Household waiting for each released day */
  requestedBy: Record<string, string>
}

export function WeekDetailView({
  week,
  days,
  today,
  releases,
  plans,
  householdId,
  isOwn,
  canRelease,
  prev,
  next,
  dayTransfers,
  households,
  sent,
  requestedBy,
}: WeekDetailViewProps) {
  const { household } = week
  const isPast = week.week_end < today
  const isShared = week.type !== 'household'
  const releaseByDay = new Map(releases.map((r) => [r.date, r]))
  const isFree = (d: string) => d >= today && releaseByDay.get(d)?.status === 'released'
  const isTaken = (d: string) => releaseByDay.get(d)?.status === 'claimed'

  const alreadyRequested = sent.filter((s) => s.type === 'request').flatMap((s) => s.days)
  const canRequest = !isOwn && days.some((d) => isFree(d) && !alreadyRequested.includes(d))
  const canSwap = days.some((d) => d >= today && !isTaken(d))
  const title = [
    `Vika ${week.week_number}`,
    household?.name,
    isShared && SHARED_WEEK_NAMES[week.type],
  ]
  const href = (page: string) => weekHref(week.year, week.week_number, page)

  return (
    <div>
      <div className="flex items-center justify-between border-b border-stone-100 px-4 py-1">
        <CalendarBackLink weekStart={week.week_start} weekEnd={week.week_end} today={today} />
        <div className="-mr-3 flex">
          {prev && <WeekArrow {...prev} Icon={ChevronLeft} />}
          {next && <WeekArrow {...next} Icon={ChevronRight} />}
        </div>
      </div>

      <div className="px-4 py-3" style={getHouseholdStyle(household?.color ?? '#57534e')}>
        <h1 className="font-semibold">{title.filter(Boolean).join(' · ')}</h1>
        <p className="text-sm">
          {formatWeekRange(week.week_start, week.week_end)}
          {isOwn && ' · þín vika'}
        </p>
      </div>

      {sent.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex min-h-11 items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-stone-800 transition-colors hover:bg-amber-100"
        >
          <Clock className="h-4 w-4 shrink-0 text-amber-800" />
          <span className="flex-1">
            <span className="block font-medium">
              {item.byMe ? 'Þú hefur' : 'Fjölskyldan þín hefur'}{' '}
              {item.type === 'request' ? 'óskað eftir dögum' : 'lagt til skipti'}
            </span>
            <span className="block">{formatDays(item.days)}</span>
            <span className="block text-stone-700">
              {item.answers ? `Bíður svars: ${item.answers}` : 'Bíður samþykkis í þinni fjölskyldu'}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-stone-600" />
        </Link>
      ))}

      <ul className="divide-y divide-stone-100 px-4">
        {days.map((day) => {
          const release = releaseByDay.get(day)
          const signups = isShared
            ? plans.filter((p) => p.date === day).map((p) => households.get(p.household_id))
            : []
          const status = isShared
            ? {
                text: signups.length ? `${signups.length} skráð` : 'Enginn skráður',
                color: signups.length ? 'text-green-700' : 'text-stone-600',
              }
            : release?.status === 'claimed'
              ? {
                  text: `Frátekið – ${households.get(release.claimed_by_household_id ?? '')?.name}`,
                  color: 'text-green-700',
                }
              : release
                ? { text: 'Laust', color: `rounded px-1.5 ${FREE_CLASS}` }
                : plans.some((p) => p.date === day)
                  ? { text: 'Staðfest', color: 'text-green-700' }
                  : { text: 'Úthlutað', color: 'text-stone-600' }
          const transfer = dayTransfers[day]

          return (
            <li key={day} className="py-1.5">
              <div className="flex min-h-9 flex-wrap items-center gap-x-2">
                <span className="mr-auto text-base text-stone-800">
                  {formatDay(day)}
                  {day === today && <span className="text-sm text-stone-600"> · í dag</span>}
                </span>
                {isOwn && canRelease && release && isFree(day) && (
                  <RetractDayButton
                    dayReleaseId={release.id}
                    date={day}
                    requestedBy={requestedBy[day]}
                  />
                )}
                <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
              </div>
              {signups.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-700">
                  {signups.map((hh) => hh && <HouseholdName key={hh.id} household={hh} />)}
                </div>
              )}
              {transfer && (
                <div className="flex items-center gap-1.5 text-sm text-stone-600">
                  <HouseholdName household={transfer.from} />
                  <ArrowRight className="h-3 w-3 shrink-0" role="img" aria-label="til" />
                  <HouseholdName household={transfer.to} />
                  <span>({transfer.type === 'swap' ? 'skipti' : 'beiðni'})</span>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {!isPast && (
        <div className="mt-4 flex flex-col gap-2 px-4 pb-8">
          {isShared && (
            <Action href={href('stadfesta')} Icon={CalendarCheck} primary>
              {plans.some((p) => p.household_id === householdId)
                ? 'Breyta skráningu'
                : 'Skrá okkur'}
            </Action>
          )}
          {!isShared && isOwn && (
            <>
              <Action href={href('stadfesta')} Icon={CalendarCheck} primary>
                Staðfesta nýtingu
              </Action>
              {canRelease && (
                <Action href={href('losa')} Icon={CalendarX}>
                  Gera daga lausa
                </Action>
              )}
            </>
          )}
          {!isShared && canRequest && (
            <Action href={href('beidni')} Icon={CalendarPlus} primary>
              Óska eftir dögum
            </Action>
          )}
          {!isShared && canSwap && (
            <Action href={href('skipti')} Icon={ArrowLeftRight} primary={!isOwn && !canRequest}>
              Leggja til skipti
            </Action>
          )}
        </div>
      )}
    </div>
  )
}

function WeekArrow({ href, label, Icon }: { href: string; label: string; Icon: LucideIcon }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-lg text-green-700 transition-colors hover:bg-stone-100"
    >
      <Icon className="h-5 w-5" />
    </Link>
  )
}

function HouseholdName({ household }: { household: Household }) {
  return (
    <span className="flex items-center gap-1">
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: household.color }}
      />
      {household.name}
    </span>
  )
}

function Action({
  href,
  Icon,
  primary = false,
  children,
}: { href: string; Icon: LucideIcon; primary?: boolean; children: string }) {
  return (
    <Link
      href={href}
      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
        primary
          ? 'border-green-700 bg-green-700 text-white hover:bg-green-800'
          : 'border-stone-300 text-stone-700 hover:bg-stone-50'
      }`}
    >
      <Icon className="h-4 w-4" />
      {children}
    </Link>
  )
}
