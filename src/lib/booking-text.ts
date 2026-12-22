import { formatDay, formatWeekRange } from '@/lib/dates'
import type { Request, RequestStatus, SwapStatus } from '@/types/db'

/** Icelandic uses the singular for 1, 21, 31… but not 11 */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : many}`
}

/** "fim 8. júl – lau 10. júl, mán 12. júl" */
export function formatDays(days: string[]): string {
  const ranges: { start: string; end: string }[] = []
  for (const day of [...days].sort()) {
    const last = ranges.at(-1)
    if (last && Date.parse(day) - Date.parse(last.end) <= 86400000) last.end = day
    else ranges.push({ start: day, end: day })
  }
  return ranges
    .map((r) =>
      r.start === r.end ? formatDay(r.start).toLowerCase() : formatWeekRange(r.start, r.end),
    )
    .join(', ')
}

/** "Guðrún (Maggi)", or just "Óli" when the person has the same name as the household */
export function personLabel(person: string | null | undefined, household: string): string {
  return person && person !== household ? `${person} (${household})` : household
}

const CANCEL_REASONS = {
  taken: 'dagarnir fóru til annarrar fjölskyldu',
  retracted: 'dagarnir eru ekki lengur lausir',
  week_moved: 'vikan skipti um eiganda',
}

/** `answers`: the household whose answer is awaited; null when it is the reader's own */
export function statusLabel(
  {
    status,
    cancel_reason,
  }: Pick<Request, 'cancel_reason'> & { status: RequestStatus | SwapStatus },
  answers: string | null,
): string {
  switch (status) {
    case 'approved':
      return 'Samþykkt'
    case 'declined':
      return 'Hafnað'
    case 'cancelled':
      return cancel_reason ? `Féll niður: ${CANCEL_REASONS[cancel_reason]}` : 'Afturkallað'
    default:
      return answers ? `Bíður svars: ${answers}` : 'Bíður samþykkis í þinni fjölskyldu'
  }
}
