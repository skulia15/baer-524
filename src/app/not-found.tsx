import { NotFoundMessage } from '@/components/ui/not-found-message'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Síðan fannst ekki' }

export default function NotFound() {
  return (
    <main>
      <NotFoundMessage />
    </main>
  )
}
