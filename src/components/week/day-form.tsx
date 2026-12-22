'use client'

import { DayPicker } from '@/components/forms/day-picker'
import { MessageField } from '@/components/forms/message-field'
import { useSubmit } from '@/hooks/use-submit'
import type { DayNotes } from '@/lib/day-notes'
import type { ActionResult } from '@/lib/result'
import { useState } from 'react'

interface DayFormProps {
  label: string
  days: string[]
  notes: DayNotes
  /** Days already saved */
  saved?: string[]
  /** Allows saving with nothing selected, which clears what was saved */
  allowEmpty?: boolean
  withMessage?: boolean
  action: (days: string[], message?: string) => Promise<ActionResult>
  submitLabel: string
  submittingLabel: string
  successMessage: string
  doneHref: string
}

export function DayForm({
  label,
  days,
  notes,
  saved = [],
  allowEmpty = false,
  withMessage = false,
  action,
  submitLabel,
  submittingLabel,
  successMessage,
  doneHref,
}: DayFormProps) {
  const { submit, submitting } = useSubmit()
  const [selected, setSelected] = useState(saved)
  const [message, setMessage] = useState('')

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit(() => action(selected, message || undefined), successMessage, doneHref)
      }}
    >
      <DayPicker label={label} days={days} notes={notes} value={selected} onChange={setSelected} />
      {withMessage && (
        <div className="mt-4">
          <MessageField
            id="message"
            label="Skilaboð (valfrjálst)"
            value={message}
            onChange={setMessage}
          />
        </div>
      )}
      <button
        type="submit"
        disabled={submitting || (!allowEmpty && selected.length === 0)}
        className="mt-6 w-full rounded-xl bg-green-700 py-3 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
      >
        {submitting ? submittingLabel : submitLabel}
      </button>
    </form>
  )
}
