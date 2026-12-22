import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard, authLinkClass } from '../../auth-card'
import { ForgotPasswordForm } from './forgot-password-form'

export const metadata: Metadata = { title: 'Gleymt lykilorð' }

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Gleymt lykilorð"
      text="Skrifaðu netfangið þitt og við sendum þér hlekk til að velja nýtt lykilorð."
    >
      <ForgotPasswordForm />
      <p className="mt-5 border-t border-stone-200 pt-4 text-sm text-stone-600">
        Einfaldast er að skrá sig inn með Google. Þá þarf ekkert lykilorð, ef Google-netfangið er
        það sama og er skráð hér.
      </p>
      <Link href="/login" className={`mt-1 -mb-2 ${authLinkClass}`}>
        Aftur í innskráningu
      </Link>
    </AuthCard>
  )
}
