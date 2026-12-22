'use client'

import { requestPasswordReset } from '@/actions/auth'
import { FormError, TextField, primaryButtonClass } from '@/components/ui/form-fields'
import { callAction } from '@/lib/call-action'
import { useState } from 'react'

export function ForgotPasswordForm() {
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = new FormData(e.currentTarget).get('email') as string
    setError('')
    setSent(false)
    setLoading(true)
    const result = await callAction(() => requestPasswordReset(email))
    setLoading(false)
    if (result.error) setError(result.error)
    else setSent(true)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField label="Netfang" name="email" type="email" autoComplete="email" required />
      <FormError>{error}</FormError>
      {sent && (
        <output className="block rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          Ef netfangið er skráð færðu póst með hlekk innan skamms. Kíktu líka í ruslpóstinn.
        </output>
      )}
      <button type="submit" disabled={loading} className={primaryButtonClass}>
        {loading ? 'Sendir…' : 'Senda hlekk'}
      </button>
    </form>
  )
}
