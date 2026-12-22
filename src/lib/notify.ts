import 'server-only'
import { notificationEmailHtml, sendEmail } from '@/lib/email'
import { createServiceClient } from '@/lib/supabase/service'
import type { NotificationType } from '@/types/db'

type Recipient = { id: string; email: string }

export async function headsOf(householdId: string | null): Promise<Recipient[]> {
  if (!householdId) return []
  const { data } = await createServiceClient()
    .from('profile')
    .select('id, email')
    .eq('household_id', householdId)
    .eq('role', 'head')
  return data ?? []
}

/** The person who made a request or swap; nobody if they have since been removed */
export async function creator(userId: string | null): Promise<Recipient[]> {
  if (!userId) return []
  const { data } = await createServiceClient().from('profile').select('id, email').eq('id', userId)
  return data ?? []
}

/** Notifies people in the app, and by email when `email` is given */
export async function notify(
  recipients: Recipient[],
  {
    type,
    message,
    reference,
    email,
  }: {
    type: NotificationType
    message: string
    reference: { type: 'request' | 'swap_proposal' | 'week_allocation'; id: string }
    email?: { subject: string; note?: string | null }
  },
) {
  if (recipients.length === 0) return
  const { error } = await createServiceClient()
    .from('notification')
    .insert(
      recipients.map((r) => ({
        user_id: r.id,
        type,
        reference_id: reference.id,
        reference_type: reference.type,
        message,
        read: false,
      })),
    )
  // The change itself is already saved, so a lost notification must not report it as failed
  if (error) console.error('[notify]', error)

  if (!email) return
  const path =
    reference.type === 'request'
      ? `/tilkynningar/beidni/${reference.id}`
      : `/tilkynningar/skipti/${reference.id}`
  for (const r of recipients) {
    sendEmail(r.email, email.subject, notificationEmailHtml(message, path, email.note))
  }
}

export type Cancelled = {
  id: string
  type: 'request' | 'swap_proposal'
  created_by: string | null
}[]

/** Tells senders that their pending request or swap was cancelled by someone else's change */
export async function notifyCancelled(cancelled: Cancelled, reason: string) {
  for (const c of cancelled) {
    await notify(await creator(c.created_by), {
      type: 'auto_cancelled',
      message: `${c.type === 'request' ? 'Beiðni þín' : 'Skiptatillaga þín'} féll niður: ${reason}`,
      reference: { type: c.type, id: c.id },
    })
  }
}
