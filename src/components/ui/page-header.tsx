import { BackLink } from '@/components/ui/back-link'
import type { ReactNode } from 'react'

export function PageHeader({
  title,
  back,
  children,
}: { title: string; back: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex min-h-11 items-center gap-1">
      <BackLink href={back} />
      <h1 className="font-semibold text-stone-900">{title}</h1>
      {children}
    </div>
  )
}
