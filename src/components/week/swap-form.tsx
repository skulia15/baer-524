'use client'

import { createSwap } from '@/actions/swap'
import { DayPicker } from '@/components/forms/day-picker'
import { MessageField } from '@/components/forms/message-field'
import { useSubmit } from '@/hooks/use-submit'
import type { DayNotes } from '@/lib/day-notes'
import { useState } from 'react'

export type SwapWeek = {
  id: string
  year: number
  label: string
  days: string[]
  notes: DayNotes
}

interface SwapFormProps {
  mine: SwapWeek[]
  others: SwapWeek[]
  /** The week the person came from, preselected on the side it belongs to */
  currentId: string
  doneHref: string
}

export function SwapForm({ mine, others, currentId, doneHref }: SwapFormProps) {
  const { submit, submitting } = useSubmit()
  const has = (weeks: SwapWeek[]) => weeks.some((w) => w.id === currentId)
  const [give, setGive] = useState({ week: has(mine) ? currentId : '', days: [] as string[] })
  const [get, setGet] = useState({ week: has(others) ? currentId : '', days: [] as string[] })
  const [message, setMessage] = useState('')

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit(
          () => createSwap(give.week, give.days, get.week, get.days, message || undefined),
          'Tillaga send',
          doneHref,
        )
      }}
    >
      <WeekDays id="give" label="Þú gefur" weeks={mine} value={give} onChange={setGive} />
      <WeekDays id="get" label="Þú færð" weeks={others} value={get} onChange={setGet} />
      <MessageField
        id="message"
        label="Skilaboð (valfrjálst)"
        value={message}
        onChange={setMessage}
      />
      <button
        type="submit"
        disabled={submitting || give.days.length === 0 || get.days.length === 0}
        className="mt-6 w-full rounded-xl bg-green-700 py-3 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
      >
        {submitting ? 'Sendir…' : 'Senda tillögu'}
      </button>
    </form>
  )
}

interface WeekDaysProps {
  id: string
  label: string
  weeks: SwapWeek[]
  value: { week: string; days: string[] }
  onChange: (value: { week: string; days: string[] }) => void
}

function WeekDays({ id, label, weeks, value, onChange }: WeekDaysProps) {
  const selected = weeks.find((w) => w.id === value.week)
  const years = [...new Set(weeks.map((w) => w.year))]

  return (
    <section className="mb-6">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-stone-900">
        {label}
      </label>
      <select
        id={id}
        value={value.week}
        onChange={(e) => onChange({ week: e.target.value, days: [] })}
        className="mb-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-stone-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
      >
        <option value="">Veldu viku</option>
        {years.map((year) => (
          <optgroup key={year} label={String(year)}>
            {weeks
              .filter((w) => w.year === year)
              .map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      {selected && (
        <DayPicker
          label={`${label}: dagar`}
          days={selected.days}
          notes={selected.notes}
          value={value.days}
          onChange={(days) => onChange({ ...value, days })}
        />
      )}
    </section>
  )
}
