import { PageHeader } from '@/components/ui/page-header'
import { requireMember } from '@/lib/session'
import type { Household, Profile } from '@/types/db'
import { Mail, Phone } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Tengiliðir' }

const linkClass = 'flex min-h-11 items-center gap-2 text-sm text-stone-700 hover:text-green-700'

export default async function TengilidirPage() {
  const { supabase } = await requireMember()

  const { data, error } = await supabase
    .from('profile')
    .select('*, household:household_id(*)')
    .eq('role', 'head')
    .order('name')
  if (error) throw new Error(`Could not load contacts: ${error.message}`)
  const heads = data as (Profile & { household: Household | null })[]

  return (
    <div className="px-4 py-4">
      <PageHeader title="Tengiliðir" back="/stillingar" />
      <div className="space-y-3">
        {heads.map(({ id, name, email, phone, household }) => (
          <div key={id} className="rounded-xl border border-stone-200 px-4 py-3">
            <div className="mb-1 flex items-center gap-2">
              {household && (
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: household.color }}
                />
              )}
              <h2 className="min-w-0 wrap-anywhere font-medium text-stone-900">{name}</h2>
              {household && household.name !== name && (
                <p className="text-sm text-stone-600">{household.name}</p>
              )}
            </div>
            <a href={`mailto:${email}`} className={linkClass}>
              <Mail className="h-4 w-4 shrink-0 text-stone-500" aria-hidden="true" />
              <span className="min-w-0 wrap-anywhere">{email}</span>
            </a>
            {phone ? (
              <a href={`tel:${phone}`} className={linkClass}>
                <Phone className="h-4 w-4 shrink-0 text-stone-500" aria-hidden="true" />
                {phone}
              </a>
            ) : (
              <p className="flex min-h-11 items-center gap-2 text-sm text-stone-600">
                <Phone className="h-4 w-4 shrink-0 text-stone-500" aria-hidden="true" />
                Símanúmer ekki skráð
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
