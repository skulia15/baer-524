'use client'

import { type TouchEvent, useRef } from 'react'

const MIN_DISTANCE = 60

/** Which way a touch moved, or null when it was short or mostly vertical (scrolling) */
export function swipeDirection(dx: number, dy: number): 'left' | 'right' | null {
  if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return null
  return dx < 0 ? 'left' : 'right'
}

export function useSwipe(onSwipeLeft: () => void, onSwipeRight: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null)

  return {
    onTouchStart: (e: TouchEvent) => {
      // Two fingers means zooming
      start.current =
        e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    },
    onTouchEnd: (e: TouchEvent) => {
      if (!start.current) return
      const { clientX, clientY } = e.changedTouches[0]
      const direction = swipeDirection(clientX - start.current.x, clientY - start.current.y)
      start.current = null
      if (direction === 'left') onSwipeLeft()
      if (direction === 'right') onSwipeRight()
    },
  }
}
