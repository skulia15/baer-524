import { BackLink } from '@/components/ui/back-link'
import type { ReactNode } from 'react'

interface FormPageProps {
  backHref: string
  title: string
  subtitle: string
  children: ReactNode
}

/** Heading and back button shared by the forms under a week */
export function FormPage({ backHref, title, subtitle, children }: FormPageProps) {
  return (
    <div className="px-4 py-3">
      <div className="mb-3 flex items-center gap-1">
        <BackLink href={backHref} />
        <div>
          <h1 className="font-semibold text-stone-900">{title}</h1>
          <p className="text-sm text-stone-600">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  )
}
