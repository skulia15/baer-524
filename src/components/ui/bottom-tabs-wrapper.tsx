'use client'

import { useUnreadCount } from '@/hooks/use-unread-count'
import { BottomTabs } from './bottom-tabs'

export function BottomTabsWrapper() {
  const count = useUnreadCount()
  return <BottomTabs unreadCount={count} />
}
