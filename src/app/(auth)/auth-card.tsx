import type { ReactNode } from 'react'

export const authLinkClass =
  'flex min-h-11 items-center justify-center text-sm font-medium text-green-700 underline underline-offset-2'

/** The small centered card behind sign-up and the password pages */
export function AuthCard({
  title,
  text,
  children,
}: { title: string; text?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 px-6 py-8">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="mb-1 text-sm font-medium text-stone-600">Bær 524</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">
            {title}
          </h1>
          {text && <p className="mt-2 text-sm text-stone-600">{text}</p>}
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">{children}</div>
      </div>
    </div>
  )
}
