import { ApproveDeclineForm } from '@/components/forms/approve-decline-form'
import { CancelForm } from '@/components/forms/cancel-form'
import { personLabel, plural, statusLabel } from '@/lib/booking-text'
import { requireMember } from '@/lib/session'
import type { Household, Request } from '@/types/db'
import type { Metadata } from 'next'
import { DayList, Details, type LinkedWeek } from '../../details'
import { Gone } from '../../gone'
import { loadProposal } from '../../load-proposal'

export const metadata: Metadata = { title: 'Beiðni' }

type Row = Request & { sender: Household; week: LinkedWeek & { household: Household | null } }

export default async function BeidniDetailPage({
  params,
}: { params: Promise<{ requestId: string }> }) {
  const { requestId } = await params
  const { profile } = await requireMember()
  const { proposal: request, creator } = await loadProposal<Row>(
    'request',
    '*, sender:requesting_household_id(*), week:target_week_allocation_id(*, household:household_id(*), year:year_id(year))',
    requestId,
  )
  if (!request) return <Gone />

  const { sender, week } = request
  const isSender = profile.household_id === sender.id
  const awaitsSender = request.status === 'pending_own_head'
  const isPending = awaitsSender || request.status === 'pending_releasing_head'
  const canApprove =
    profile.role === 'head' &&
    isPending &&
    (awaitsSender ? isSender : profile.household_id === week.household_id)
  const answers = awaitsSender ? sender.name : (week.household?.name ?? null)

  return (
    <Details
      title="Beiðni"
      heading={`${personLabel(creator, sender.name)} óskar eftir ${plural(request.requested_days.length, 'degi', 'dögum')}`}
      message={request.sender_message}
      status={statusLabel(request, awaitsSender && isSender ? null : answers)}
      declineReason={request.decline_reason}
      actions={
        canApprove ? (
          <ApproveDeclineForm
            type="request"
            id={requestId}
            forwardsTo={awaitsSender ? (week.household?.name ?? null) : null}
          />
        ) : (
          isPending && isSender && <CancelForm type="request" id={requestId} />
        )
      }
    >
      <DayList
        title={week.household ? `Vikan er í eigu: ${week.household.name}` : 'Sameiginleg vika'}
        week={week}
        days={request.requested_days}
      />
    </Details>
  )
}
