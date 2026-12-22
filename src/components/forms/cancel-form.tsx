'use client'

import { cancelRequest } from '@/actions/request'
import { cancelSwap } from '@/actions/swap'
import { ConfirmButtons } from '@/components/forms/confirm-buttons'
import { useSubmit } from '@/hooks/use-submit'
import { useState } from 'react'

interface CancelFormProps {
  type: 'request' | 'swap'
  id: string
}

const TEXT = {
  request: {
    button: 'Afturkalla beiðni',
    question: 'Viltu afturkalla beiðnina?',
    done: 'Beiðni afturkölluð',
  },
  swap: {
    button: 'Afturkalla tillögu',
    question: 'Viltu afturkalla tillöguna?',
    done: 'Tillaga afturkölluð',
  },
}

export function CancelForm({ type, id }: CancelFormProps) {
  const { submit, submitting } = useSubmit()
  const [confirming, setConfirming] = useState(false)
  const text = TEXT[type]

  if (confirming) {
    return (
      <ConfirmButtons
        question={text.question}
        confirmLabel="Já, afturkalla"
        busy={submitting}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          submit(
            () => (type === 'request' ? cancelRequest(id) : cancelSwap(id)),
            text.done,
            '/tilkynningar',
          )
        }
      />
    )
  }
  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="w-full rounded-xl border border-stone-300 py-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
    >
      {text.button}
    </button>
  )
}
