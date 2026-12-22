'use client'

import { ErrorMessage, type ErrorPageProps } from '@/components/ui/error-message'
import './globals.css'

// Replaces the root layout when that layout itself fails, so it brings its own <html>
export default function GlobalError(props: ErrorPageProps) {
  return (
    <html lang="is">
      <body className="bg-white text-gray-900 antialiased">
        <title>Eitthvað fór úrskeiðis · Bær 524</title>
        <main>
          <ErrorMessage {...props} />
        </main>
      </body>
    </html>
  )
}
