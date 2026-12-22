'use client'

import { retractRelease } from '@/actions/release'
import { ConfirmButtons } from '@/components/forms/confirm-buttons'
import { useSubmit } from '@/hooks/use-submit'
import { formatDay } from '@/lib/dates'
import { useState } from 'react'

interface RetractDayButtonProps {
  dayReleaseId: string
  date: string
  /** Household whose pending request for this day would be cancelled */
  requestedBy: string | undefined
}

export function RetractDayButton({ dayReleaseId, date, requestedBy }: RetractDayButtonProps) {
  const { submit, submitting } = useSubmit()
  const [confirming, setConfirming] = useState(false)

  const retract = () =>
    submit(() => retractRelease([dayReleaseId]), `${formatDay(date)} er ekki lengur laus`)

  if (confirming) {
    return (
      <div className="order-last w-full py-2">
        <ConfirmButtons
          question={`${requestedBy} hefur óskað eftir þessum degi. Ef þú tekur hann til baka fellur öll beiðnin niður.`}
          confirmLabel="Taka til baka"
          busy={submitting}
          onCancel={() => setConfirming(false)}
          onConfirm={retract}
        />
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={requestedBy ? () => setConfirming(true) : retract}
      disabled={submitting}
      aria-label={`Taka ${formatDay(date).toLowerCase()} til baka`}
      className="min-h-11 rounded-lg px-2 text-sm font-medium text-green-700 underline underline-offset-2 disabled:opacity-50"
    >
      {submitting ? 'Vistar…' : 'Taka til baka'}
    </button>
  )
}
