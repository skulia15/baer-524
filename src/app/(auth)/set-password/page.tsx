import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard, authLinkClass } from '../auth-card'
import { SetPasswordForm } from './set-password-form'

export const metadata: Metadata = { title: 'Nýtt lykilorð' }

export default async function SetPasswordPage({
  searchParams,
}: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!token && !user) {
    return (
      <AuthCard
        title="Nýtt lykilorð"
        text="Til að velja nýtt lykilorð þarftu að opna hlekkinn í póstinum frá okkur."
      >
        <Link href="/login/gleymt" className={authLinkClass}>
          Fá sendan hlekk
        </Link>
        <Link href="/login" className={authLinkClass}>
          Aftur í innskráningu
        </Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Nýtt lykilorð" text="Veldu nýtt lykilorð til að halda áfram.">
      <SetPasswordForm resetToken={token} />
    </AuthCard>
  )
}
