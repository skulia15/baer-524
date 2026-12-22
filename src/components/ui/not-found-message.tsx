import { StatusPage, statusPrimaryClass } from '@/components/ui/status-page'
import Link from 'next/link'

export function NotFoundMessage() {
  return (
    <StatusPage title="Síðan fannst ekki" text="Hlekkurinn er rangur eða síðan er ekki lengur til.">
      <Link href="/dagatal" className={statusPrimaryClass}>
        Opna dagatal
      </Link>
    </StatusPage>
  )
}
