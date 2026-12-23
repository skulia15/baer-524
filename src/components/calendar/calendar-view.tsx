'use client'

import { ActionBar } from '@/components/ui/action-bar'
import {
  type ApprovedSwap,
  type CalendarWeek,
  type Plan,
  confirmedDays,
  swappedFrom,
} from '@/lib/calendar'
import type { NextStay } from '@/lib/next-stay'
import type { DayRelease, Household } from '@/types/db'
import { ChevronLeft, ChevronRight, LayoutGrid, List, type LucideIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useOptimistic,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react'
import { CalendarGridView } from './calendar-grid-view'
import { HouseholdFilter } from './household-filter'
import { getLastVisit, rememberVisit } from './last-visit'
import { NextStayCard } from './next-stay-card'
import { VIEW_COOKIE, type ViewMode, parseViewMode } from './view-mode'
import { WeekRow } from './week-row'

export interface CalendarData {
  weeks: CalendarWeek[]
  releases: DayRelease[]
  /** Days from today on that households have confirmed */
  plans: Plan[]
  households: Household[]
  currentHouseholdId: string
  year: number
  today: string
  approvedSwaps: ApprovedSwap[]
  /** Household whose days stand out; null shows everyone */
  filter: string | null
}

interface CalendarViewProps extends Omit<CalendarData, 'filter'> {
  /** From the cookie, so the server renders the chosen view */
  serverViewMode: ViewMode
  pendingCount: number
  openDayCount: number
  nextStay: NextStay | null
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

/** Tailwind's `xl` */
const isWide = () => window.matchMedia('(min-width: 80rem)').matches

/**
 * The calendar starts at today, except on wide screens, where the months
 * that are over come first. Years without today show from the top.
 */
function scrollToToday() {
  const month = document.querySelector('[data-this-month]')
  if (month && isWide()) month.scrollIntoView()
  else window.scrollTo(0, 0)
}

export function CalendarView({
  serverViewMode,
  pendingCount,
  openDayCount,
  nextStay,
  notice,
  ...data
}: CalendarViewProps) {
  const { year, households, currentHouseholdId, today } = data
  const router = useRouter()
  const viewMode = useSyncExternalStore(subscribeToViewMode, readViewMode, () => serverViewMode)
  const [switching, startTransition] = useTransition()
  const [shownYear, setShownYear] = useOptimistic(year)
  const [filter, setFilter] = useState(() => getLastVisit()?.filter ?? null)
  const thisYear = Number(today.slice(0, 4))

  function changeFilter(next: string | null) {
    setFilter(next)
    rememberVisit({ year, view: viewMode, filter: next })
  }

  function goToToday() {
    if (shownYear === thisYear) scrollToToday()
    else changeYear(thisYear)
  }

  function changeYear(target: number) {
    startTransition(() => {
      setShownYear(target)
      router.push(`/dagatal?ar=${target}`, { scroll: false })
    })
  }

  // Before the first paint, so the calendar never shows in the wrong place first
  useLayoutEffect(() => {
    const last = getLastVisit()
    if (last?.year === year && last.view === viewMode) window.scrollTo(0, last.scrollY)
    else scrollToToday()
  }, [year, viewMode])

  // Next scrolls to the top after the effect above when a link leads here. That is where
  // today is, except on wide screens.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each calendar shown
  useEffect(() => {
    if (isWide() && window.scrollY === 0) scrollToToday()
  }, [year, viewMode])

  return (
    <div data-wide onClickCapture={() => rememberVisit({ year, view: viewMode, filter })}>
      <div className="sticky top-0 z-20 flex h-14 items-center justify-between bg-white px-3 shadow-sm md:px-6">
        <h1 className="sr-only">Dagatal {shownYear}</h1>
        <div className="-ml-2 flex items-center">
          <YearButton
            label={`Dagatal ${shownYear - 1}`}
            Icon={ChevronLeft}
            onClick={() => changeYear(shownYear - 1)}
          />
          <span
            aria-live="polite"
            className="font-display text-2xl font-semibold tabular-nums text-stone-900"
          >
            {shownYear}
          </span>
          <YearButton
            label={`Dagatal ${shownYear + 1}`}
            Icon={ChevronRight}
            onClick={() => changeYear(shownYear + 1)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goToToday}
            className="h-11 rounded-lg px-2 text-sm font-semibold text-green-700 transition-colors hover:bg-stone-100"
          >
            Í dag
          </button>
          <div className="flex rounded-lg bg-stone-100">
            <ViewButton mode="list" current={viewMode} label="Listi" Icon={List} />
            <ViewButton mode="grid" current={viewMode} label="Mánuðir" Icon={LayoutGrid} />
          </div>
        </div>
      </div>

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_16rem] xl:gap-x-8 xl:px-6">
        {/* Above the calendar, or beside it and always in view on wide screens */}
        <div className="xl:sticky xl:top-14 xl:col-start-2 xl:row-start-1 xl:self-start xl:pt-4">
          <div className="flex flex-col gap-2 px-3 pt-2 md:flex-row md:px-6 md:pt-4 md:*:max-w-md md:*:flex-1 xl:flex-col xl:p-0">
            {nextStay && (
              <NextStayCard
                stay={nextStay}
                color={households.find((h) => h.id === currentHouseholdId)?.color}
              />
            )}
            <ActionBar pendingCount={pendingCount} />
            {notice}
          </div>
          <HouseholdFilter
            households={households}
            currentHouseholdId={currentHouseholdId}
            openDayCount={openDayCount}
            value={filter}
            onChange={changeFilter}
          />
        </div>

        <div
          aria-busy={switching}
          className={`px-3 pb-8 pt-1 transition-opacity md:px-6 xl:col-start-1 xl:row-start-1 xl:px-0 ${
            switching ? 'opacity-40' : ''
          }`}
        >
          {data.weeks.length > 0 &&
            (viewMode === 'grid' ? (
              <CalendarGridView {...data} filter={filter} />
            ) : (
              <div className="md:max-w-2xl md:pt-3">
                <WeekList {...data} filter={filter} />
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}

function WeekList({
  weeks,
  releases,
  plans,
  households,
  currentHouseholdId,
  year,
  today,
  approvedSwaps,
  filter,
}: CalendarData) {
  const householdMap = new Map(households.map((h) => [h.id, h]))
  // Weeks that are over are hidden in the current year only
  const isCurrentYear = Number(today.slice(0, 4)) === year

  const hasDays = (week: CalendarWeek) =>
    (week.type === 'household' && week.household_id === filter) ||
    releases.some((r) => r.week_allocation_id === week.id && r.claimed_by_household_id === filter)
  const shown = weeks
    .filter((w) => !isCurrentYear || w.week_end >= today)
    .filter((w) => !filter || hasDays(w))

  if (shown.length === 0) {
    return <p className="py-8 text-center text-sm text-stone-600">Engar vikur eftir á árinu</p>
  }
  return shown.map((week) => (
    <WeekRow
      key={week.id}
      week={week}
      household={householdMap.get(week.household_id ?? '') ?? null}
      releases={releases.filter((r) => r.week_allocation_id === week.id)}
      confirmed={confirmedDays(week, plans, releases, today).length}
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
      className={`flex h-11 w-11 items-center gap-2 md:w-auto md:px-3 justify-center rounded-lg transition-colors ${
        mode === current ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'
      }`}
    >
      <Icon className="h-5 w-5" />
      <span className="hidden text-sm font-semibold md:inline">{label}</span>
    </button>
  )
}
