'use client'

import { updatePhone } from '@/actions/auth'
import { FormError, TextField } from '@/components/ui/form-fields'
import { callAction } from '@/lib/call-action'
import { normalizePhone } from '@/lib/phone'
import { useState } from 'react'

export default function PhoneForm({ currentPhone }: { currentPhone: string | null }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [savedPhone, setSavedPhone] = useState(currentPhone)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const phone = new FormData(e.currentTarget).get('phone') as string
    setLoading(true)
    const result = await callAction(() => updatePhone(phone))
    setLoading(false)
    if (result.error) return setError(result.error)
    setSavedPhone(normalizePhone(phone) ?? null)
    setEditing(false)
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between">
        <p>
          <span className="text-stone-600">Símanúmer:</span>{' '}
          <span className="text-stone-800">{savedPhone ?? 'Ekki skráð'}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            setError('')
            setEditing(true)
          }}
          aria-label="Breyta símanúmeri"
          className="-mr-3 min-h-11 rounded-lg px-3 font-medium text-green-700 hover:bg-stone-50"
        >
          Breyta
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-3">
      <TextField
        label="Símanúmer"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="555 1234"
        defaultValue={savedPhone ?? ''}
      />
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 rounded-lg bg-green-700 px-4 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Vistar…' : 'Vista'}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="min-h-11 rounded-lg px-4 text-stone-700 hover:bg-stone-100"
        >
          Hætta við
        </button>
      </div>
    </form>
  )
}
