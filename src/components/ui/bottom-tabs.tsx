'use client'

import { Bell, CalendarDays, Settings, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface BottomTabsProps {
  unreadCount: number
}

/** The main menu: tabs at the bottom on phones, a sidebar on computers */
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white md:inset-y-0 md:right-auto md:w-52 md:border-r md:border-t-0 md:px-3 md:py-4"
    >
      <Link
        href="/dagatal"
        className="mb-4 hidden px-3 font-display text-2xl font-semibold text-stone-900 md:block"
      >
        Bær 524
      </Link>
      <div className="mx-auto flex max-w-[430px] items-center justify-around md:flex-col md:items-stretch md:gap-1">
        {tabs.map(({ href, label, Icon }) => {
          // The admin page is reached from the settings
          const isActive = (pathname === '/admin' ? '/stillingar' : pathname).startsWith(href)
          const isNotif = href === '/tilkynningar'
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors md:flex-row md:gap-3 md:rounded-lg md:px-3 md:text-sm ${
                isActive ? 'text-green-700 md:bg-green-50' : 'text-stone-600 md:hover:bg-stone-100'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.5} aria-hidden="true" />
              <span>{label}</span>
              {isNotif && unreadCount > 0 && (
                <span className="absolute left-1/2 top-1.5 ml-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white md:static md:ml-auto">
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
