import { ApproveDeclineForm } from '@/components/forms/approve-decline-form'
import { CancelForm } from '@/components/forms/cancel-form'
import { personLabel, statusLabel } from '@/lib/booking-text'
import { requireMember } from '@/lib/session'
import type { Household, SwapProposal } from '@/types/db'
import type { Metadata } from 'next'
import { DayList, Details, type LinkedWeek } from '../../details'
import { Gone } from '../../gone'
import { loadProposal } from '../../load-proposal'

export const metadata: Metadata = { title: 'Skiptatillaga' }

type Row = SwapProposal & { a: Household; b: Household; week_a: LinkedWeek; week_b: LinkedWeek }

export default async function SkiptiDetailPage({
  params,
}: { params: Promise<{ swapId: string }> }) {
  const { swapId } = await params
  const { profile } = await requireMember()
  const { proposal: swap, creator } = await loadProposal<Row>(
    'swap_proposal',
    '*, a:household_a_id(*), b:household_b_id(*), week_a:allocation_a_id(*, year:year_id(year)), week_b:allocation_b_id(*, year:year_id(year))',
    swapId,
  )
  if (!swap) return <Gone />

  const { a, b } = swap
  const isSender = profile.household_id === a.id
  const awaitsSender = swap.status === 'pending_own_head'
  const isPending = awaitsSender || swap.status === 'pending_other_head'
  const canApprove =
    profile.role === 'head' &&
    isPending &&
    (awaitsSender ? isSender : profile.household_id === b.id)
  const answers = awaitsSender ? a.name : b.name

  return (
    <Details
      title="Skiptatillaga"
      heading={`${personLabel(creator, a.name)} leggur til skipti`}
      message={swap.sender_message}
      status={statusLabel(swap, awaitsSender && isSender ? null : answers)}
      declineReason={swap.decline_reason}
      actions={
        canApprove ? (
          <ApproveDeclineForm type="swap" id={swapId} forwardsTo={awaitsSender ? b.name : null} />
        ) : (
          isPending && isSender && <CancelForm type="swap" id={swapId} />
        )
      }
    >
      <DayList title={`${a.name} gefur`} week={swap.week_a} days={swap.days_a} />
      <DayList title={`${b.name} gefur`} week={swap.week_b} days={swap.days_b} />
    </Details>
  )
}
