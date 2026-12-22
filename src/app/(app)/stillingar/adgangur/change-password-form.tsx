'use client'

import { changePassword } from '@/actions/auth'
import { FormError, PasswordField, primaryButtonClass } from '@/components/ui/form-fields'
import { callAction } from '@/lib/call-action'
import { MIN_PASSWORD, PASSWORD_ERROR } from '@/lib/credentials'
import { useState } from 'react'

export default function ChangePasswordForm({ email }: { email: string }) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const pw = fd.get('password') as string
    setSuccess(false)
    if (pw.length < MIN_PASSWORD) return setError(PASSWORD_ERROR)
    if (pw !== fd.get('password2')) return setError('Lykilorðin stemma ekki')
    setError('')
    setLoading(true)
    const result = await callAction(() => changePassword(pw))
    setLoading(false)
    if (result.error) return setError(result.error)
    setSuccess(true)
    form.reset()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Tells password managers which account the new password belongs to */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        label="Nýtt lykilorð"
        name="password"
        autoComplete="new-password"
        hint
        required
        minLength={MIN_PASSWORD}
      />
      <PasswordField
        label="Nýja lykilorðið aftur"
        name="password2"
        autoComplete="new-password"
        required
      />
      <FormError>{error}</FormError>
      {success && (
        <output className="block rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          Lykilorði breytt
        </output>
      )}
      <button type="submit" disabled={loading} className={primaryButtonClass}>
        {loading ? 'Vistar…' : 'Breyta lykilorði'}
      </button>
    </form>
  )
}
