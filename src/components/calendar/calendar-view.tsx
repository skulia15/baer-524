'use client'

import { ActionBar } from '@/components/ui/action-bar'
import { plural } from '@/lib/booking-text'
import { type ApprovedSwap, type CalendarWeek, swappedFrom } from '@/lib/calendar'
import type { DayRelease, Household } from '@/types/db'
import { ChevronLeft, ChevronRight, LayoutGrid, List, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  type ReactNode,
  useLayoutEffect,
  useOptimistic,
  useSyncExternalStore,
  useTransition,
} from 'react'
import { CalendarGridView } from './calendar-grid-view'
import { HouseholdLegend } from './household-legend'
import { getLastVisit, rememberVisit } from './last-visit'
import { VIEW_COOKIE, type ViewMode, parseViewMode } from './view-mode'
import { WeekRow } from './week-row'

export interface CalendarData {
  weeks: CalendarWeek[]
  releases: DayRelease[]
  households: Household[]
  currentHouseholdId: string
  year: number
  today: string
  approvedSwaps: ApprovedSwap[]
}

interface CalendarViewProps extends CalendarData {
  /** From the cookie, so the server renders the chosen view */
  serverViewMode: ViewMode
  pendingCount: number
  openDayCount: number
  notice: ReactNode
}

const VIEW_EVENT = 'calendar-view-mode'
const subscribeToViewMode = (onChange: () => void) => {
  window.addEventListener(VIEW_EVENT, onChange)
  return () => window.removeEventListener(VIEW_EVENT, onChange)
}
const readViewMode = () =>
  parseViewMode(document.cookie.match(new RegExp(`${VIEW_COOKIE}=(\\w+)`))?.[1])

function setViewMode(mode: ViewMode) {
  document.cookie = `${VIEW_COOKIE}=${mode}; path=/; max-age=31536000; samesite=lax`
  window.dispatchEvent(new Event(VIEW_EVENT))
}

export function CalendarView({
  serverViewMode,
  pendingCount,
  openDayCount,
  notice,
  ...data
}: CalendarViewProps) {
  const { year, households, currentHouseholdId } = data
  const router = useRouter()
  const viewMode = useSyncExternalStore(subscribeToViewMode, readViewMode, () => serverViewMode)
  const [switching, startTransition] = useTransition()
  const [shownYear, setShownYear] = useOptimistic(year)

  function changeYear(target: number) {
    startTransition(() => {
      setShownYear(target)
      router.push(`/dagatal?ar=${target}`)
    })
  }

  useLayoutEffect(() => {
    const last = getLastVisit()
    window.scrollTo(0, last?.year === year ? last.scrollY : 0)
  }, [year])

  return (
    <div>
      <div className="sticky top-0 z-20 bg-white shadow-sm">
        <div className="flex items-center justify-between px-3 py-1.5">
          <h1 className="font-display text-xl font-semibold text-stone-900">Bær 524</h1>
          <div className="flex items-center">
            <YearButton
              label={`Dagatal ${shownYear - 1}`}
              Icon={ChevronLeft}
              onClick={() => changeYear(shownYear - 1)}
            />
            <span aria-live="polite" className="font-semibold tabular-nums text-stone-900">
              {shownYear}
            </span>
            <YearButton
              label={`Dagatal ${shownYear + 1}`}
              Icon={ChevronRight}
              onClick={() => changeYear(shownYear + 1)}
            />
          </div>
          <div className="flex rounded-lg bg-stone-100">
            <ViewButton mode="list" current={viewMode} label="Listi" Icon={List} />
            <ViewButton mode="grid" current={viewMode} label="Mánuðir" Icon={LayoutGrid} />
          </div>
        </div>
        <ActionBar pendingCount={pendingCount} />
      </div>

      {openDayCount > 0 && (
        <Link
          href="/dagatal/laust"
          className="mx-3 mt-2 flex min-h-11 items-center justify-between rounded-xl bg-orange-50 px-4 text-sm font-medium text-orange-800"
        >
          {plural(openDayCount, 'laus dagur', 'lausir dagar')}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
      {notice}
      <HouseholdLegend households={households} currentHouseholdId={currentHouseholdId} />

      <div
        aria-busy={switching}
        onClickCapture={() => rememberVisit(year)}
        className={`px-3 pb-8 pt-1 transition-opacity ${switching ? 'opacity-40' : ''}`}
      >
        {data.weeks.length > 0 &&
          (viewMode === 'grid' ? <CalendarGridView {...data} /> : <WeekList {...data} />)}
      </div>
    </div>
  )
}

function WeekList({
  weeks,
  releases,
  households,
  currentHouseholdId,
  year,
  today,
  approvedSwaps,
}: CalendarData) {
  const householdMap = new Map(households.map((h) => [h.id, h]))
  // Weeks that are over are hidden in the current year only
  const isCurrentYear = Number(today.slice(0, 4)) === year

  return weeks
    .filter((w) => !isCurrentYear || w.week_end >= today)
    .map((week) => (
      <WeekRow
        key={week.id}
        week={week}
        household={householdMap.get(week.household_id ?? '') ?? null}
        releases={releases.filter((r) => r.week_allocation_id === week.id)}
        isOwn={week.household_id === currentHouseholdId}
        today={today}
        swappedFrom={householdMap.get(swappedFrom(week, approvedSwaps) ?? '') ?? null}
        households={householdMap}
      />
    ))
}

function YearButton({
  label,
  Icon,
  onClick,
}: { label: string; Icon: LucideIcon; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-700 transition-colors hover:bg-stone-100"
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}

function ViewButton({
  mode,
  current,
  label,
  Icon,
}: { mode: ViewMode; current: ViewMode; label: string; Icon: LucideIcon }) {
  return (
    <button
      type="button"
      onClick={() => setViewMode(mode)}
      aria-label={label}
      aria-pressed={mode === current}
      className={`flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${
        mode === current ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}
