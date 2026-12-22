'use client'

import { login } from '@/actions/auth'
import {
  FormError,
  PasswordField,
  TextField,
  primaryButtonClass,
} from '@/components/ui/form-fields'
import { GoogleSignIn } from '@/components/ui/google-sign-in'
import { callAction } from '@/lib/call-action'
import { safeNext } from '@/lib/sign-in'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { authLinkClass } from '../auth-card'

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [error, setError] = useState(initialError ?? '')
  const [loading, setLoading] = useState(false)

  // The message has been shown; without this a reload or bookmark would show it again
  useEffect(() => {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('error')) return
    url.searchParams.delete('error')
    window.history.replaceState(null, '', url)
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    const result = await callAction(() =>
      login(fd.get('email') as string, fd.get('password') as string),
    )
    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }
    // The origin is spelled out so that no form of `next` can be read as another site
    window.location.href = window.location.origin + safeNext(next)
  }

  return (
    <>
      {error && (
        <div className="mb-4">
          <FormError>{error}</FormError>
        </div>
      )}
      <GoogleSignIn next={next} onError={setError} />
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Netfang" name="email" type="email" autoComplete="username" required />
        <PasswordField label="Lykilorð" name="password" autoComplete="current-password" required />
        <button type="submit" disabled={loading} className={primaryButtonClass}>
          {loading ? 'Skráir inn…' : 'Skrá inn'}
        </button>
      </form>
      <Link href="/login/gleymt" className={`mt-2 -mb-2 ${authLinkClass}`}>
        Gleymt lykilorð?
      </Link>
    </>
  )
}
