import { plural } from '@/lib/booking-text'
import { AlertTriangle } from 'lucide-react'
import Link from 'next/link'

export function ActionBar({ pendingCount }: { pendingCount: number }) {
  if (pendingCount === 0) return null

  return (
    <Link
      href="/tilkynningar"
      className="flex min-h-11 items-center gap-2 rounded-xl bg-amber-200 px-4 text-sm font-medium text-amber-950"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      {plural(pendingCount, 'mál bíður', 'mál bíða')} svars frá þér
    </Link>
  )
}
