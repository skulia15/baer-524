import 'server-only'
import { escapeHtml, notificationEmailHtml, sendEmail } from '@/lib/email'
import { notificationHref } from '@/lib/notification-href'
import { createServiceClient } from '@/lib/supabase/service'
import type { NotificationType } from '@/types/db'

type Recipient = { id: string; email: string }

/**
 * Emails marked `trial` reach the families only when FAMILY_EMAILS is 'on'. Until then the
 * admin gets them instead, with a line saying who they were for.
 */
export const isTrial = () => process.env.FAMILY_EMAILS !== 'on'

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
    once = false,
    saveFor = recipients,
  }: {
    type: NotificationType
    message: string
    reference: { type: 'request' | 'swap_proposal' | 'week_allocation'; id: string }
    /** `path` is the page to open; requests and swaps have their own */
    email?: { subject: string; note?: string | null; path?: string; trial?: boolean }
    /** Do nothing if it can't be saved, for types the database allows only once per person */
    once?: boolean
    /** Who sees it in the app, if not the same people */
    saveFor?: Recipient[]
  },
) {
  if (recipients.length === 0 || saveFor.length === 0) return
  const referenceColumns = { reference_id: reference.id, reference_type: reference.type }
  const { error } = await createServiceClient()
    .from('notification')
    .insert(
      saveFor.map((r) => ({
        user_id: r.id,
        type,
        ...referenceColumns,
        message,
        read: false,
      })),
    )
  if (error) {
    // 23505: a unique index says it was sent before
    if (once && error.code === '23505') return
    // The change itself is already saved, so a lost notification must not report it as failed
    console.error('[notify]', error)
    if (once) return
  }

  if (!email) return
  const path = email.path ?? notificationHref(referenceColumns, new Map())
  const to = recipients.map((r) => r.email)
  const html = notificationEmailHtml(message, path, email.note)
  if (email.trial && isTrial()) {
    const admin = process.env.ADMIN_EMAIL
    if (!admin) return
    const wouldReach = `<p>Prufa, aðeins send þér. Hefði farið á: ${escapeHtml(to.join(', '))}</p>`
    sendEmail([admin], `[Prufa] ${email.subject}`, html + wouldReach)
    return
  }
  sendEmail(to, email.subject, html)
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
