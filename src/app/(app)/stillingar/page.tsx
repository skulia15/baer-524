import { isAdmin } from '@/lib/admin'
import { requireMember } from '@/lib/session'
import {
  CalendarDays,
  CalendarSync,
  ChevronRight,
  KeyRound,
  Phone,
  Settings,
  UserPlus,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Stillingar' }

export default async function StillingarPage() {
  const { user, profile } = await requireMember()
  const isHead = profile.role === 'head'
  const admin = isAdmin(user)

  const links = [
    { href: '/stillingar/uppsetning', label: 'Uppsetning árs', Icon: CalendarDays, show: admin },
    { href: '/stillingar/bjoda', label: 'Bjóða notanda', Icon: UserPlus, show: isHead },
    { href: '/stillingar/dagatal', label: 'Dagatal í síma', Icon: CalendarSync, show: true },
    { href: '/stillingar/tengilidir', label: 'Tengiliðir', Icon: Phone, show: true },
    { href: '/admin', label: 'Stjórnun', Icon: Settings, show: admin },
    { href: '/stillingar/adgangur', label: 'Aðgangur', Icon: KeyRound, show: true },
  ].filter((link) => link.show)

  return (
    <div>
      <div className="border-b border-stone-100 px-4 py-3">
        <h1 className="font-semibold text-stone-900">Stillingar</h1>
      </div>
      <div className="divide-y divide-stone-100">
        {links.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-12 items-center justify-between px-4 py-3.5 transition-colors hover:bg-stone-50"
          >
            <span className="flex items-center gap-3 text-sm text-stone-800">
              <Icon className="h-4 w-4 text-stone-500" aria-hidden="true" />
              {label}
            </span>
            <ChevronRight className="h-4 w-4 text-stone-500" aria-hidden="true" />
          </Link>
        ))}
      </div>
      <p className="px-4 py-4 text-sm text-stone-600">
        {profile.name} · {profile.household.name} ·{' '}
        <span className="font-medium">{isHead ? 'Eigandi' : 'Fjölskyldumeðlimur'}</span>
      </p>
    </div>
  )
}
