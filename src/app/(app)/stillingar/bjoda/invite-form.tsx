'use client'

import { generateInviteLink } from '@/actions/invite'
import { CopyButton } from '@/components/ui/copy-button'
import { FormError, primaryButtonClass } from '@/components/ui/form-fields'
import { callAction } from '@/lib/call-action'
import { useState } from 'react'

export function InviteForm({ householdId }: { householdId: string }) {
  const [inviteUrl, setInviteUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGenerate() {
    setLoading(true)
    setError('')
    setInviteUrl('')
    const result = await callAction(() => generateInviteLink(householdId))
    if (result.error) setError(result.error)
    else if ('url' in result) setInviteUrl(result.url ?? '')
    setLoading(false)
  }

  async function handleShare() {
    setError('')
    try {
      await navigator.share({ text: 'Þér er boðið að vera með í Bær 524:', url: inviteUrl })
    } catch (err) {
      // AbortError: the share sheet was closed without choosing anything
      if ((err as Error).name !== 'AbortError')
        setError('Ekki tókst að senda hlekkinn. Prófaðu að afrita hann.')
    }
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        className={
          inviteUrl
            ? 'min-h-11 w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50'
            : primaryButtonClass
        }
      >
        {loading ? 'Býr til…' : inviteUrl ? 'Búa til annan hlekk' : 'Búa til boðshlekk'}
      </button>
      <FormError>{error}</FormError>
      {inviteUrl && (
        <div aria-live="polite">
          <h2 className="mb-1.5 text-sm font-medium text-stone-700">Boðshlekkur</h2>
          <p className="mb-3 break-all rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
            {inviteUrl}
          </p>
          <div className="space-y-2">
            {/* Rendered only after a click, so `navigator` is always there */}
            {'share' in navigator && (
              <button type="button" onClick={handleShare} className={primaryButtonClass}>
                Senda hlekk
              </button>
            )}
            <CopyButton text={inviteUrl} label="Afrita hlekk" />
          </div>
        </div>
      )}
    </div>
  )
}
