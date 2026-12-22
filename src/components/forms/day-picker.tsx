'use client'

import { formatDay } from '@/lib/dates'
import type { DayNotes } from '@/lib/day-notes'

interface DayPickerProps {
  /** Names the group for screen readers */
  label: string
  days: string[]
  /** Days with a note can't be changed; the note says why */
  notes?: DayNotes
  onChange: (selected: string[]) => void
  value: string[]
}

export function DayPicker({ label, days, notes = {}, onChange, value }: DayPickerProps) {
  const selectable = days.filter((d) => !notes[d])
  const locked = value.filter((d) => notes[d])
  const allSelected = selectable.every((d) => value.includes(d))

  const toggle = (day: string) =>
    onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day])

  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="divide-y divide-stone-100">
        {days.map((day) => (
          <label
            key={day}
            className={`flex min-h-12 items-center gap-3 text-base ${
              notes[day] ? 'text-stone-600' : 'cursor-pointer text-stone-800'
            }`}
          >
            <input
              type="checkbox"
              checked={value.includes(day)}
              disabled={!!notes[day]}
              onChange={() => toggle(day)}
              className="h-5 w-5 rounded border-stone-300 accent-green-700"
            />
            {formatDay(day)}
            {notes[day] && <span className="ml-auto text-sm">{notes[day]}</span>}
          </label>
        ))}
      </div>
      {selectable.length > 1 && (
        <button
          type="button"
          onClick={() => onChange([...locked, ...(allSelected ? [] : selectable)])}
          className="mt-1 min-h-11 text-sm font-medium text-green-700 underline underline-offset-2"
        >
          {allSelected ? 'Afvelja alla' : 'Velja alla'}
        </button>
      )}
    </fieldset>
  )
}
