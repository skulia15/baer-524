import type { ReactNode } from 'react'

export const statusActionClass =
  'flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors'
export const statusPrimaryClass = `${statusActionClass} bg-green-700 text-white hover:bg-green-800`
export const statusSecondaryClass = `${statusActionClass} border border-stone-300 text-stone-700 hover:bg-stone-50`

/** A full-screen message with actions below it: page not found, or something failed */
export function StatusPage({
  title,
  text,
  children,
}: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center px-6 py-12 text-center">
      <h1 className="font-display text-2xl font-semibold text-stone-900">{title}</h1>
      <p className="mt-2 text-base text-stone-600">{text}</p>
      <div className="mt-6 space-y-3">{children}</div>
    </div>
  )
}
