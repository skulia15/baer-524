import { PageHeader } from '@/components/ui/page-header'
import { isAdmin } from '@/lib/admin'
import { requireMember } from '@/lib/session'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { InviteForm } from './invite-form'

export const metadata: Metadata = { title: 'Bjóða notanda' }

export default async function BjodaPage() {
  const { user, profile } = await requireMember()
  if (profile.role !== 'head' && !isAdmin(user)) redirect('/stillingar')

  return (
    <div className="px-4 py-4">
      <PageHeader title="Bjóða notanda" back="/stillingar" />
      <p className="mb-4 text-sm text-stone-600">
        Búðu til boðshlekk í fjölskylduna „{profile.household.name}“ og sendu hann í skilaboðum eða
        tölvupósti. Hlekkurinn gildir í 7 daga og aðeins fyrir einn.
      </p>
      <InviteForm householdId={profile.household_id} />
    </div>
  )
}
