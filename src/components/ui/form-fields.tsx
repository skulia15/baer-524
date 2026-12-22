'use client'

import { MIN_PASSWORD } from '@/lib/credentials'
import { type ComponentProps, type ReactNode, useId, useState } from 'react'

export const inputClass =
  'min-h-11 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20'

export const labelClass = 'mb-1.5 block text-sm font-medium text-stone-700'

export function TextField({
  label,
  ...input
}: { label: string } & Omit<ComponentProps<'input'>, 'id' | 'className'>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input id={id} {...input} className={inputClass} />
    </div>
  )
}

type PasswordProps = Omit<ComponentProps<'input'>, 'type' | 'className'> & {
  autoComplete: 'new-password' | 'current-password'
}

export function PasswordInput(props: PasswordProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative w-full min-w-0">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
        className={`${inputClass} pr-16`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Fela lykilorð' : 'Sýna lykilorð'}
        className="absolute inset-y-0 right-0 min-h-11 min-w-14 rounded-lg px-3 text-sm font-medium text-green-700"
      >
        {visible ? 'Fela' : 'Sýna'}
      </button>
    </div>
  )
}

export function PasswordField({
  label,
  hint,
  ...input
}: { label: string; hint?: boolean } & Omit<PasswordProps, 'id'>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <PasswordInput id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-stone-600">
          Að minnsta kosti {MIN_PASSWORD} stafir
        </p>
      )}
    </div>
  )
}

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      {children}
    </p>
  )
}

export const primaryButtonClass =
  'min-h-11 w-full rounded-xl bg-green-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50'
