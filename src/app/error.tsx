'use client'

import { ErrorMessage, type ErrorPageProps } from '@/components/ui/error-message'

export default function ErrorPage(props: ErrorPageProps) {
  return (
    <main>
      <ErrorMessage {...props} />
    </main>
  )
}
