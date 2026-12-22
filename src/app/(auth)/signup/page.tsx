import { invitedTo } from '@/lib/redeem-invite'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard, authLinkClass } from '../auth-card'
import { SignupForm } from './signup-form'

export const metadata: Metadata = { title: 'Nýr aðgangur' }

export default async function SignupPage({
  searchParams,
}: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  const household = token ? await invitedTo(token) : null

  if (!token || !household) {
    return (
      <AuthCard title="Boðshlekkur" text="Þessi hlekkur virkar ekki lengur. Biddu um nýjan.">
        <p className="text-sm text-stone-600">
          Hver hlekkur gildir í 7 daga og aðeins fyrir einn. Ef þú ert nú þegar með aðgang geturðu
          skráð þig inn.
        </p>
        <Link href="/login" className={`mt-2 -mb-2 ${authLinkClass}`}>
          Skrá inn
        </Link>
      </AuthCard>
    )
  }

  return (
    // Quoted because the family names are first names, which would otherwise need declining
    <AuthCard
      title={`Þér er boðið í fjölskylduna „${household}“`}
      text="Skráðu þig með Google eða veldu lykilorð."
    >
      <SignupForm token={token} />
    </AuthCard>
  )
}
