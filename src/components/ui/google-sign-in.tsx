'use client'

import { startGoogleSignIn } from '@/actions/auth'
import { callAction } from '@/lib/call-action'
import { useEffect, useState } from 'react'

// Google button plus the divider that separates it from the password form below it
export function GoogleSignIn({
  inviteToken,
  next,
  onError,
}: {
  inviteToken?: string
  next?: string
  onError: (message: string) => void
}) {
  const [loading, setLoading] = useState(false)

  // Safari shows this page exactly as it was left when someone comes back from Google
  useEffect(() => {
    const reset = () => setLoading(false)
    window.addEventListener('pageshow', reset)
    return () => window.removeEventListener('pageshow', reset)
  }, [])

  async function handleClick() {
    onError('')
    setLoading(true)
    const result = await callAction(() => startGoogleSignIn({ inviteToken, next }))
    if ('url' in result) {
      window.location.href = result.url
      return
    }
    onError(result.error)
    setLoading(false)
  }

  return (
    <div className="mb-5">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white px-4 text-base font-medium text-stone-800 transition-colors hover:bg-stone-50 disabled:opacity-50"
      >
        <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        {loading ? 'Opna Google...' : 'Halda áfram með Google'}
      </button>
      <div className="mt-5 flex items-center gap-3 text-sm text-stone-600">
        <span className="h-px flex-1 bg-stone-200" />
        eða með lykilorði
        <span className="h-px flex-1 bg-stone-200" />
      </div>
    </div>
  )
}
