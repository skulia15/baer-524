import { logout } from '@/actions/auth'
import { PageHeader } from '@/components/ui/page-header'
import { requireMember } from '@/lib/session'
import type { Metadata } from 'next'
import ChangePasswordForm from './change-password-form'
import PhoneForm from './phone-form'

export const metadata: Metadata = { title: 'Aðgangur' }

export default async function AdgangurPage() {
  const { profile } = await requireMember()

  const rows = [
    ['Nafn', profile.name],
    ['Netfang', profile.email],
    ['Fjölskylda', profile.household.name],
    ['Hlutverk', profile.role === 'head' ? 'Eigandi' : 'Fjölskyldumeðlimur'],
  ]

  return (
    <div className="px-4 py-4">
      <PageHeader title="Aðgangur" back="/stillingar" />
      <div className="mb-6 rounded-xl border border-stone-200 p-4 text-sm">
        <dl className="space-y-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="inline text-stone-600">{label}:</dt>{' '}
              <dd className="inline wrap-anywhere text-stone-800">{value}</dd>
            </div>
          ))}
        </dl>
        <PhoneForm currentPhone={profile.phone} />
      </div>
      <div className="mb-6 rounded-xl border border-stone-200 p-4">
        <h2 className="mb-3 font-medium text-stone-800">Breyta lykilorði</h2>
        <ChangePasswordForm email={profile.email} />
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="min-h-11 w-full rounded-xl border border-red-200 py-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
        >
          Skrá út
        </button>
      </form>
    </div>
  )
}
