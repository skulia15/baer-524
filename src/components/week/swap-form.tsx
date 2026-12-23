'use client'

import { createSwap } from '@/actions/swap'
import { MessageField } from '@/components/forms/message-field'
import { useSubmit } from '@/hooks/use-submit'
import { useState } from 'react'
import { SwapCalendar, type SwapSide, type SwapWeek } from './swap-calendar'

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
  const [give, setGive] = useState<SwapSide>({ week: has(mine) ? currentId : '', days: [] })
  const [get, setGet] = useState<SwapSide>({ week: has(others) ? currentId : '', days: [] })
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
      <SwapCalendar id="give" label="Þú gefur" weeks={mine} value={give} onChange={setGive} />
      <SwapCalendar id="get" label="Þú færð" weeks={others} value={get} onChange={setGet} />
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
