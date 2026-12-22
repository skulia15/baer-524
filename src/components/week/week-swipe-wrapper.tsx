'use client'

import { useSwipe } from '@/hooks/use-swipe'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'

interface WeekSwipeWrapperProps {
  children: ReactNode
  prevHref: string | null
  nextHref: string | null
}

export function WeekSwipeWrapper({ children, prevHref, nextHref }: WeekSwipeWrapperProps) {
  const router = useRouter()
  const handlers = useSwipe(
    () => nextHref && router.push(nextHref),
    () => prevHref && router.push(prevHref),
  )

  return (
    <div {...handlers} className="min-h-screen">
      {children}
    </div>
  )
}
