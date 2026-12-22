'use client'

import { approveRequest, declineRequest } from '@/actions/request'
import { approveSwap, declineSwap } from '@/actions/swap'
import { MessageField } from '@/components/forms/message-field'
import { useSubmit } from '@/hooks/use-submit'
import { useState } from 'react'

interface ApproveDeclineFormProps {
  type: 'request' | 'swap'
  id: string
  /** The family's own head answers first; approving then sends it on to this household */
  forwardsTo: string | null
}

const TEXT = {
  request: { approved: 'Beiðni samþykkt', declined: 'Beiðni hafnað' },
  swap: { approved: 'Skipti samþykkt', declined: 'Skiptatillögu hafnað' },
}

export function ApproveDeclineForm({ type, id, forwardsTo }: ApproveDeclineFormProps) {
  const { submit, submitting } = useSubmit()
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')

  const approve = () =>
    submit(
      () => (type === 'request' ? approveRequest(id) : approveSwap(id)),
      forwardsTo ? `Samþykkt og send áfram. Bíður svars: ${forwardsTo}` : TEXT[type].approved,
      '/tilkynningar',
    )

  const decline = () =>
    submit(
      () => (type === 'request' ? declineRequest(id, reason) : declineSwap(id, reason)),
      TEXT[type].declined,
      '/tilkynningar',
    )

  if (declining) {
    return (
      <div className="space-y-3">
        <MessageField id="reason" label="Ástæða (valfrjálst)" value={reason} onChange={setReason} />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setDeclining(false)}
            disabled={submitting}
            className="flex-1 rounded-xl border border-stone-300 py-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
          >
            Hætta við
          </button>
          <button
            type="button"
            onClick={decline}
            disabled={submitting}
            className="flex-1 rounded-xl bg-red-700 py-3 text-sm font-medium text-white transition-colors hover:bg-red-800 disabled:opacity-50"
          >
            {submitting ? 'Vistar…' : 'Staðfesta höfnun'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3">
      <button
        type="button"
        onClick={approve}
        disabled={submitting}
        className="flex-1 rounded-xl bg-green-700 py-3 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
      >
        {submitting ? 'Vistar…' : 'Samþykkja'}
      </button>
      <button
        type="button"
        onClick={() => setDeclining(true)}
        disabled={submitting}
        className="flex-1 rounded-xl border border-red-300 py-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
      >
        Hafna
      </button>
    </div>
  )
}
