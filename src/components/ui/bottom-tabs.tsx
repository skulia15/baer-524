'use client'

import { Bell, CalendarDays, Settings, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface BottomTabsProps {
  unreadCount: number
}

export function BottomTabs({ unreadCount }: BottomTabsProps) {
  const pathname = usePathname()

  const tabs = [
    { href: '/dagatal', label: 'Dagatal', Icon: CalendarDays },
    { href: '/tilkynningar', label: 'Tilkynningar', Icon: Bell },
    { href: '/innkaup', label: 'Innkaup', Icon: ShoppingCart },
    { href: '/stillingar', label: 'Stillingar', Icon: Settings },
  ]

  return (
    <nav
      aria-label="Aðalvalmynd"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200 bg-white"
    >
      <div className="mx-auto flex max-w-[430px] items-center justify-around">
        {tabs.map(({ href, label, Icon }) => {
          const isActive = pathname.startsWith(href)
          const isNotif = href === '/tilkynningar'
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors ${
                isActive ? 'text-green-700' : 'text-stone-600'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.5} aria-hidden="true" />
              <span>{label}</span>
              {isNotif && unreadCount > 0 && (
                <span className="absolute left-1/2 top-1.5 ml-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                  <span className="sr-only"> ólesnar</span>
                </span>
              )}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
