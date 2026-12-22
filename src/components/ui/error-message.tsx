'use client'

import { StatusPage, statusPrimaryClass, statusSecondaryClass } from '@/components/ui/status-page'
import { useEffect } from 'react'

export type ErrorPageProps = { error: Error & { digest?: string }; retry: () => void }

export function ErrorMessage({ error, retry }: ErrorPageProps) {
  useEffect(() => console.error(error), [error])
  return (
    <StatusPage
      title="Eitthvað fór úrskeiðis"
      text="Ekki tókst að opna síðuna. Athugaðu netið og reyndu aftur."
    >
      <button type="button" onClick={retry} className={statusPrimaryClass}>
        Reyna aftur
      </button>
      {/* A plain link: a full page load also recovers from a broken client state */}
      <a href="/dagatal" className={statusSecondaryClass}>
        Opna dagatal
      </a>
    </StatusPage>
  )
}
