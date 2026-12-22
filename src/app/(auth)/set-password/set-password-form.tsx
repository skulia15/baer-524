'use client'

import { setPassword } from '@/actions/auth'
import { FormError, PasswordField, primaryButtonClass } from '@/components/ui/form-fields'
import { callAction } from '@/lib/call-action'
import { MIN_PASSWORD, PASSWORD_ERROR } from '@/lib/credentials'
import Link from 'next/link'
import { useState } from 'react'
import { authLinkClass } from '../auth-card'

export function SetPasswordForm({ resetToken }: { resetToken?: string }) {
  const [token, setToken] = useState(resetToken)
  const [error, setError] = useState('')
  const [tokenFailed, setTokenFailed] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const pw = fd.get('password') as string
    setTokenFailed(false)
    if (pw.length < MIN_PASSWORD) return setError(PASSWORD_ERROR)
    if (pw !== fd.get('password2')) return setError('Lykilorðin stemma ekki')
    setError('')
    setLoading(true)
    const result = await callAction(() => setPassword(pw, token))
    setLoading(false)
    // On success the action redirects and there is no result
    if (!result) return
    setError(result.error)
    if ('signedIn' in result && result.signedIn) {
      // The token is spent, but it signed the person in, so another try works without it
      setToken(undefined)
      window.history.replaceState(null, '', '/set-password')
    } else {
      setTokenFailed(!!token)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
      <button type="submit" disabled={loading} className={primaryButtonClass}>
        {loading ? 'Vistar…' : 'Vista lykilorð'}
      </button>
      {tokenFailed && (
        <Link href="/login/gleymt" className={authLinkClass}>
          Fá nýjan hlekk
        </Link>
      )}
    </form>
  )
}
