import { CopyButton } from '@/components/ui/copy-button'
import { PageHeader } from '@/components/ui/page-header'
import { appUrl } from '@/lib/email'
import { feedToken } from '@/lib/ical'
import { requireMember } from '@/lib/session'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Dagatal í síma' }

export default async function DagatalAskriftPage() {
  const { profile } = await requireMember()
  const httpsUrl = appUrl(
    `/api/ical/${profile.household_id}?token=${feedToken(profile.household_id)}`,
  )
  const webcalUrl = httpsUrl.replace(/^https?:\/\//, 'webcal://')

  return (
    <div className="px-4 py-4">
      <PageHeader title="Dagatal í síma" back="/stillingar" />

      <p className="mb-4 text-sm text-stone-600">
        Gerðu áskrift að dögum fjölskyldunnar ({profile.household.name}) í Bæ í dagatalinu þínu
        (iPhone, Google, Outlook). Dagatalið uppfærist sjálfkrafa: ykkar vikur, dagar sem þið fáið
        eða gefið, og sameiginlegar vikur.
      </p>

      <a
        href={webcalUrl}
        className="mb-3 block w-full rounded-xl bg-green-700 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-green-800"
      >
        Bæta við dagatal
      </a>
      <CopyButton text={httpsUrl} label="Afrita slóð" />

      <p className="mt-4 text-sm text-stone-600">
        Google Calendar: Stillingar → Bæta við dagatali → Af slóð, og límdu slóðina inn. Slóðin er
        einkaslóð fjölskyldunnar, ekki deila henni með öðrum.
      </p>
    </div>
  )
}
