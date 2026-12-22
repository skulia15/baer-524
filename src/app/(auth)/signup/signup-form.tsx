'use client'

import { signupViaInvite } from '@/actions/auth'
import {
  FormError,
  PasswordField,
  TextField,
  primaryButtonClass,
} from '@/components/ui/form-fields'
import { GoogleSignIn } from '@/components/ui/google-sign-in'
import { callAction } from '@/lib/call-action'
import { MIN_PASSWORD } from '@/lib/credentials'
import { useState } from 'react'

export function SignupForm({ token }: { token: string }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    const result = await callAction(() =>
      signupViaInvite(
        token,
        fd.get('name') as string,
        fd.get('email') as string,
        fd.get('password') as string,
      ),
    )
    setLoading(false)
    // On success the action redirects and there is no result
    if (result) setError(result.error)
  }

  return (
    <>
      <GoogleSignIn inviteToken={token} onError={setError} />
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Nafn" name="name" autoComplete="name" required />
        <TextField label="Netfang" name="email" type="email" autoComplete="username" required />
        <PasswordField
          label="Lykilorð"
          name="password"
          autoComplete="new-password"
          hint
          required
          minLength={MIN_PASSWORD}
        />
        <FormError>{error}</FormError>
        <button type="submit" disabled={loading} className={primaryButtonClass}>
          {loading ? 'Stofnar aðgang…' : 'Stofna aðgang'}
        </button>
      </form>
    </>
  )
}
