import 'server-only'
import type { ActionResult } from '@/lib/result'
import { after } from 'next/server'
import { Resend } from 'resend'

// Constructed lazily: `new Resend()` throws without an API key, which would
// break every module importing this one in environments without email.
let resend: Resend | null = null

const sender = () => process.env.EMAIL_FROM ?? 'Bær 524 <noreply@baer524.is>'

export function appUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.baer524.is'
  return `${base.replace(/\/$/, '')}${path}`
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c])

// Body for notification emails, linking to `path` in the app.
// `message` and `senderMessage` may contain user input (decline reasons, notes).
export function notificationEmailHtml(
  message: string,
  path: string,
  senderMessage?: string | null,
) {
  const note = senderMessage ? `<p><em>"${escapeHtml(senderMessage)}"</em></p>` : ''
  return `<p>Bær 524: ${escapeHtml(message)}</p>${note}<p><a href="${escapeHtml(appUrl(path))}">Opna í appi</a></p>`
}

/** Sends an email now. Resend reports failures in its result instead of throwing. */
export async function deliverEmail(
  to: string,
  subject: string,
  html: string,
): Promise<ActionResult> {
  if (!process.env.RESEND_API_KEY) return { error: 'RESEND_API_KEY vantar' }
  resend ??= new Resend(process.env.RESEND_API_KEY)
  try {
    const { error } = await resend.emails.send({
      from: sender(),
      to,
      subject,
      html,
    })
    if (!error) return { success: true }
    console.error('[email] send failed:', error)
    return { error: error.message }
  } catch (err) {
    console.error('[email] send failed:', err)
    return { error: 'Náði ekki sambandi við póstþjónustu' }
  }
}

/**
 * Emails each person separately once the response is out; `after` keeps the function alive
 * until it is done. One batch call, since a call per person can hit Resend's rate limit.
 */
export function sendEmail(to: string[], subject: string, html: string) {
  if (!process.env.RESEND_API_KEY || to.length === 0) return
  resend ??= new Resend(process.env.RESEND_API_KEY)
  const { batch } = resend
  after(async () => {
    try {
      const { error } = await batch.send(
        to.map((address) => ({ from: sender(), to: address, subject, html })),
      )
      if (error) console.error('[email] send failed:', error)
    } catch (err) {
      console.error('[email] send failed:', err)
    }
  })
}
