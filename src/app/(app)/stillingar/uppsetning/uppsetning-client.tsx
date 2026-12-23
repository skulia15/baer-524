'use client'

import { createYear, saveRotation, updateSpringWeek } from '@/actions/year'
import { RotationSorter } from '@/components/forms/rotation-sorter'
import { labelClass, primaryButtonClass } from '@/components/ui/form-fields'
import { PageHeader } from '@/components/ui/page-header'
import { useBanner } from '@/hooks/use-banner'
import { callAction } from '@/lib/call-action'
import { formatWeekRange } from '@/lib/dates'
import { SPRING_WEEK_HAS_OWNER, generateAllocations } from '@/lib/weeks'
import type { Household, Year } from '@/types/db'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const yearLinkClass =
  'flex min-h-11 items-center whitespace-nowrap rounded-lg px-1.5 text-sm font-medium text-green-700 hover:bg-stone-50'

function UnsavedNote() {
  return <p className="mb-2 text-sm font-medium text-amber-800">Óvistaðar breytingar</p>
}

export function UppsetningClient({
  year,
  years,
  households,
}: { year: number; years: Year[]; households: Household[] }) {
  const router = useRouter()
  const { showBanner } = useBanner()
  const yearRecord = years.find((y) => y.year === year)
  const laterYears = years.filter((y) => y.year > year).map((y) => y.year)

  const [order, setOrder] = useState(yearRecord?.rotation_order ?? [])
  const [springWeek, setSpringWeek] = useState(yearRecord?.spring_shared_week_number ?? null)
  const [busy, setBusy] = useState<'create' | 'order' | 'spring' | null>(null)
  const [confirming, setConfirming] = useState(false)
  const confirmRef = useRef<HTMLDivElement>(null)

  const orderChanged = !!yearRecord && order.join() !== yearRecord.rotation_order.join()
  const springChanged = !!yearRecord && springWeek !== yearRecord.spring_shared_week_number
  const unsaved = orderChanged || springChanged

  useEffect(() => {
    if (!confirming) return
    confirmRef.current?.focus({ preventScroll: true })
    confirmRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [confirming])

  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  const preview = yearRecord
    ? generateAllocations(
        { ...yearRecord, rotation_order: order, spring_shared_week_number: springWeek },
        households,
      )
    : []
  const householdMap = new Map(households.map((h) => [h.id, h]))

  // Covers every link in the header: back to settings and the neighbouring years
  function confirmLeaving(e: React.MouseEvent) {
    if (!unsaved || !(e.target as Element).closest('a')) return
    if (window.confirm('Breytingarnar eru ekki vistaðar. Viltu fara án þess að vista?')) return
    e.preventDefault()
    e.stopPropagation()
  }

  async function handleSaveOrder() {
    if (!yearRecord) return
    setBusy('order')
    const result = await callAction(() => saveRotation(yearRecord.id, order))
    setBusy(null)
    if (result.error) return showBanner(result.error, 'error')
    setConfirming(false)
    showBanner('Snúningsröð vistuð')
    router.push(`/dagatal?ar=${year}`)
  }

  async function handleSaveSpringWeek() {
    if (!yearRecord) return
    setBusy('spring')
    const result = await callAction(() => updateSpringWeek(yearRecord.id, springWeek))
    setBusy(null)
    if (result.error) return showBanner(result.error, 'error')
    showBanner('Vinnuvika vistuð')
    router.refresh()
  }

  async function handleCreateYear() {
    setBusy('create')
    const result = await callAction(() => createYear(year))
    setBusy(null)
    if (result.error) return showBanner(result.error, 'error')
    showBanner(`Árið ${year} búið til`)
    router.refresh()
  }

  return (
    <div className="px-4 py-4">
      <div onClickCapture={confirmLeaving}>
        <PageHeader title={`Uppsetning ${year}`} back="/stillingar">
          <nav aria-label="Ár" className="-mr-2 ml-auto flex">
            {years.some((y) => y.year < year) && (
              <Link href={`/stillingar/uppsetning?ar=${year - 1}`} className={yearLinkClass}>
                ← {year - 1}
              </Link>
            )}
            {yearRecord && (
              <Link href={`/stillingar/uppsetning?ar=${year + 1}`} className={yearLinkClass}>
                {year + 1} →
              </Link>
            )}
          </nav>
        </PageHeader>
      </div>

      {!yearRecord && (
        <section className="rounded-xl bg-stone-50 p-4">
          <p className="mb-3 text-sm text-stone-600">
            Árið {year} hefur ekki verið sett upp. Snúningsröðin heldur áfram þar sem {year - 1}{' '}
            endaði og hægt er að breyta henni á eftir.
          </p>
          <button
            type="button"
            onClick={handleCreateYear}
            disabled={busy !== null}
            className={primaryButtonClass}
          >
            {busy === 'create' ? 'Býr til…' : `Búa til ${year}`}
          </button>
        </section>
      )}

      {yearRecord && (
        <>
          {SPRING_WEEK_HAS_OWNER && (
            <section className="mb-8">
              <h2 className="mb-1 font-medium text-stone-800">Vinnuvika</h2>
              <p className="mb-3 text-sm text-stone-600">
                Sameiginleg vika á vorin. Beiðnir og skipti haldast þótt henni sé breytt.
              </p>
              <label htmlFor="spring-week" className={labelClass}>
                Vika
              </label>
              <select
                id="spring-week"
                value={springWeek ?? ''}
                onChange={(e) => setSpringWeek(e.target.value ? Number(e.target.value) : null)}
                className="mb-3 min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              >
                <option value="">Engin</option>
                {preview
                  .filter((a) => a.type !== 'shared_verslunarmannahelgi')
                  .map((a) => (
                    <option key={a.week_number} value={a.week_number}>
                      V.{a.week_number} {formatWeekRange(a.week_start, a.week_end)}
                    </option>
                  ))}
              </select>
              {springChanged && <UnsavedNote />}
              <button
                type="button"
                onClick={handleSaveSpringWeek}
                disabled={busy !== null || !springChanged}
                className={primaryButtonClass}
              >
                {busy === 'spring' ? 'Vistar…' : 'Vista vinnuviku'}
              </button>
            </section>
          )}

          <section>
            <h2 className="mb-1 font-medium text-stone-800">Snúningsröð</h2>
            <p className="mb-3 text-sm text-stone-600">
              <span className="pointer-fine:hidden">Haltu fingri á fjölskyldu og dragðu</span>
              <span className="hidden pointer-fine:inline">Dragðu fjölskyldu</span> til að breyta
              röðinni. Sú efsta fær viku 1.
            </p>
            <RotationSorter
              households={households}
              order={order}
              onChange={(next) => {
                setOrder(next)
                setConfirming(false)
              }}
            />

            <h3 className="mb-2 mt-4 text-sm font-medium text-stone-700">Forskoðun</h3>
            <ul
              // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable by keyboard
              tabIndex={0}
              aria-label="Forskoðun á vikum ársins"
              className="mb-4 max-h-64 overflow-y-auto rounded-xl border border-stone-200"
            >
              {preview.map((a) => {
                const hh = a.household_id ? householdMap.get(a.household_id) : null
                return (
                  <li
                    key={a.week_number}
                    className="flex items-center gap-2 border-b border-stone-100 px-3 py-1.5 text-sm last:border-0"
                  >
                    <span className="w-10 text-stone-600">V.{a.week_number}</span>
                    {a.type === 'household' ? (
                      <>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: hh?.color }}
                        />
                        <span className="text-stone-700">{hh?.name ?? '—'}</span>
                      </>
                    ) : (
                      <span className="text-stone-600">
                        {a.type === 'shared_spring' ? 'Vinnuvika' : 'Versló vika'}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>

            {orderChanged && <UnsavedNote />}
            {confirming ? (
              <div
                ref={confirmRef}
                tabIndex={-1}
                role="alertdialog"
                aria-labelledby="confirm-title"
                aria-describedby="confirm-text"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 outline-none"
              >
                <h3 id="confirm-title" className="mb-2 font-semibold text-amber-950">
                  Vista nýja röð og eyða bókunum {year}?
                </h3>
                <div id="confirm-text" className="mb-4 space-y-2 text-sm text-amber-950">
                  <p>Þetta eyðist af öllum vikum ársins {year}:</p>
                  <ul className="list-disc pl-5">
                    <li>allar beiðnir um daga, líka samþykktar</li>
                    <li>öll skipti á vikum, líka samþykkt</li>
                    <li>allir losaðir dagar</li>
                    <li>allir skráðir dagar fjölskyldnanna</li>
                  </ul>
                  {laterYears.length > 0 && (
                    <p>
                      Röðin {laterYears.join(', ')} færist líka til svo snúningurinn haldi áfram, og
                      þá eyðist það sama þar.
                    </p>
                  )}
                  <p>Ekki er hægt að afturkalla þetta. Allir fá tilkynningu um nýja röð.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="min-h-11 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700"
                  >
                    Hætta við
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveOrder}
                    disabled={busy !== null}
                    className="min-h-11 flex-1 rounded-lg bg-red-700 px-3 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {busy === 'order' ? 'Vistar…' : 'Já, vista og eyða'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={busy !== null || !orderChanged}
                className={primaryButtonClass}
              >
                Vista snúningsröð
              </button>
            )}
          </section>
        </>
      )}
    </div>
  )
}
