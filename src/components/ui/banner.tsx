'use client'

import { useBanner } from '@/hooks/use-banner'
import { CheckCircle, X, XCircle } from 'lucide-react'

export function Banner() {
  const { banner, hideBanner } = useBanner()
  const isError = banner?.variant === 'error'
  const Icon = isError ? XCircle : CheckCircle

  const content = banner && (
    <div
      className={`flex items-center gap-2 pl-4 pr-1 text-sm font-medium text-white shadow-md ${
        isError ? 'bg-red-700' : 'bg-green-700'
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <p className="flex-1 py-3">{banner.message}</p>
      <button
        type="button"
        onClick={hideBanner}
        aria-label="Loka skilaboðum"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/15"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  )

  // Both regions are always in the page: screen readers only announce changes inside
  // regions they already know about.
  return (
    <div className="fixed inset-x-0 top-0 z-50 md:left-52">
      <output className="block">{!isError && content}</output>
      <div role="alert">{isError && content}</div>
    </div>
  )
}
