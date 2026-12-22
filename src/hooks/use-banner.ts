'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

type BannerVariant = 'success' | 'error'
type BannerState = { message: string; variant: BannerVariant }

interface BannerContextValue {
  banner: BannerState | null
  showBanner: (message: string, variant?: BannerVariant) => void
  hideBanner: () => void
}

const SUCCESS_MS = 5000

export const BannerContext = createContext<BannerContextValue>({
  banner: null,
  showBanner: () => {},
  hideBanner: () => {},
})

export function useBanner() {
  return useContext(BannerContext)
}

export function useBannerState(): BannerContextValue {
  const [banner, setBanner] = useState<BannerState | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const hideBanner = useCallback(() => {
    clearTimeout(timer.current)
    setBanner(null)
  }, [])

  // Errors stay until dismissed or replaced
  const showBanner = useCallback(
    (message: string, variant: BannerVariant = 'success') => {
      clearTimeout(timer.current)
      setBanner({ message, variant })
      if (variant === 'success') timer.current = setTimeout(hideBanner, SUCCESS_MS)
    },
    [hideBanner],
  )

  useEffect(() => () => clearTimeout(timer.current), [])

  return { banner, showBanner, hideBanner }
}
