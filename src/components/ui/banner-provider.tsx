'use client'

import { BannerContext, useBannerState } from '@/hooks/use-banner'
import type { ReactNode } from 'react'

export function BannerProviderClient({ children }: { children: ReactNode }) {
  const bannerState = useBannerState()
  return <BannerContext.Provider value={bannerState}>{children}</BannerContext.Provider>
}
