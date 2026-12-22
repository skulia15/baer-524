import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Til baka"
      className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-stone-100"
    >
      <ChevronLeft className="h-5 w-5" />
    </Link>
  )
}
