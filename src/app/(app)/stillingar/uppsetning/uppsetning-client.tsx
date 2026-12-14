'use client'

import { createYear, saveRotation, updateSpringWeek } from '@/actions/year'
import { RotationSorter } from '@/components/forms/rotation-sorter'
import { useBanner } from '@/hooks/use-banner'
import { formatWeekRange } from '@/lib/dates'
import { yearFromParam } from '@/lib/rotation-year'
import { createClient } from '@/lib/supabase/client'
import { SPRING_WEEK_HAS_OWNER, generateAllocations } from '@/lib/weeks'
import type { Household, Year } from '@/types/db'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

export function UppsetningClient() {
  const router = useRouter()
  const { showBanner } = useBanner()
  const year = yearFromParam(useSearchParams().get('ar'))
  const [missing, setMissing] = useState(false)
  const [creating, setCreating] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [households, setHouseholds] = useState<Household[]>([])
  const [yearRecord, setYearRecord] = useState<Year | null>(null)
  const [order, setOrder] = useState<string[]>([])
  const [springWeek, setSpringWeekState] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [springLoading, setSpringLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: yr } = await supabase.from('year').select('*').eq('year', year).maybeSingle()
      setMissing(!yr)
      if (!yr) {
        setYearRecord(null)
        setOrder([])
        return
      }
      setYearRecord(yr)
      setOrder(yr.rotation_order)
      setSpringWeekState(yr.spring_shared_week_number)

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data: hh } = await supabase.from('household').select('*').eq('house_id', yr.house_id)
      setHouseholds(hh ?? [])
    }
    load()
  }, [year, reloadKey])

  const preview =
    yearRecord && households.length > 0
      ? generateAllocations(
          { ...yearRecord, rotation_order: order, spring_shared_week_number: springWeek },
          households,
        )
      : []

  const householdMap = new Map(households.map((h) => [h.id, h]))

  async function handleSave() {
    if (!yearRecord) return
    setLoading(true)
    const result = await saveRotation(yearRecord.id, order)
    if (result.error) {
      showBanner(result.error, 'error')
    } else {
      showBanner('Snúningsröð vistuð')
      router.push(`/dagatal?ar=${year}`)
    }
    setLoading(false)
  }

  async function handleCreateYear() {
    setCreating(true)
    const result = await createYear(year)
    if (result.error) {
      showBanner(result.error, 'error')
    } else {
      showBanner(`Árið ${year} búið til`)
      setReloadKey((k) => k + 1)
    }
    setCreating(false)
  }

  async function handleSaveSpringWeek() {
    if (!yearRecord) return
    setSpringLoading(true)
    const result = await updateSpringWeek(yearRecord.id, springWeek)
    if (result.error) {
      showBanner(result.error, 'error')
    } else {
      showBanner('Vinnuvika vistuð')
    }
    setSpringLoading(false)
  }

  return (
    <div className="px-4 py-4 pb-24">
      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg p-1 text-stone-500 transition-colors hover:bg-stone-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="font-semibold text-stone-900">Uppsetning {year}</h1>
        <Link
          href={`/stillingar/uppsetning?ar=${year + 1}`}
          className="ml-auto text-sm font-medium text-green-700"
        >
          {year + 1} →
        </Link>
      </div>

      {missing && (
        <section className="mb-6 rounded-xl bg-stone-50 p-4">
          <p className="mb-3 text-sm text-stone-600">
            Árið {year} hefur ekki verið sett upp. Snúningsröðin heldur áfram þar sem {year - 1}{' '}
            endaði og hægt er að breyta henni á eftir.
          </p>
          <button
            type="button"
            onClick={handleCreateYear}
            disabled={creating}
            className="w-full rounded-xl bg-green-700 py-3 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
          >
            {creating ? 'Býr til...' : `Búa til ${year}`}
          </button>
        </section>
      )}

      <section className="mb-6">
        <p className="text-sm font-medium text-stone-700">Snúningsröð:</p>
        <p className="mb-3 text-xs text-stone-500">
          Haltu fingri á fjölskyldu og dragðu til að breyta röðinni. Sú efsta fær viku 1.
        </p>
        <RotationSorter households={households} order={order} onChange={setOrder} />
      </section>

      {SPRING_WEEK_HAS_OWNER && (
        <section className="mb-6">
          <p className="mb-2 text-sm font-medium text-stone-700">Vinnuvika:</p>
          <select
            value={springWeek ?? ''}
            onChange={(e) => setSpringWeekState(e.target.value ? Number(e.target.value) : null)}
            className="mb-3 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
          >
            <option value="">Engin</option>
            {preview.map((a) => (
              <option key={a.week_number} value={a.week_number}>
                V.{a.week_number} {formatWeekRange(a.week_start, a.week_end)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSaveSpringWeek}
            disabled={springLoading}
            className="w-full rounded-xl bg-green-700 py-3 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
          >
            {springLoading ? 'Vistar...' : 'Vista'}
          </button>
        </section>
      )}

      {preview.length > 0 && (
        <section className="mb-6">
          <p className="mb-2 text-sm font-medium text-stone-700">Forskoðun:</p>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-stone-200">
            {preview.map((a) => {
              const hh = a.household_id ? householdMap.get(a.household_id) : null
              const isShared = a.type !== 'household'
              return (
                <div
                  key={a.week_number}
                  className="flex items-center gap-2 border-b border-stone-100 px-3 py-1.5 text-xs last:border-0"
                >
                  <span className="w-8 text-stone-400">V.{a.week_number}</span>
                  {isShared ? (
                    <span className="text-stone-500">
                      {a.type === 'shared_verslunarmannahelgi' ? 'Versló vika' : 'Vinnuvika'}
                    </span>
                  ) : (
                    <>
                      {hh && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: hh.color }}
                        />
                      )}
                      <span className="text-stone-700">{hh?.name ?? '—'}</span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {confirming ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="mb-1 text-sm font-semibold text-amber-900">Ertu viss?</p>
          <p className="mb-4 text-xs text-amber-800">
            Allar skipti- og dagabeiðnir, staðfestir notkunardagar og ónotaðir dagar verða
            fjarlægðir þegar uppsetningu ársins er breytt. Ef næstu ár eru þegar til er snúningsröð
            þeirra uppfærð svo snúningurinn haldi áfram, og það sama gildir um þau.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="flex-1 rounded-lg border border-stone-200 bg-white py-2.5 text-sm font-medium text-stone-700"
            >
              Hætta við
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="flex-1 rounded-lg bg-green-700 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {loading ? 'Vistar...' : 'Já, vista'}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={order.length === 0}
          className="w-full rounded-xl bg-green-700 py-3 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
        >
          Vista
        </button>
      )}
    </div>
  )
}
