import 'server-only'
import { requireMember } from '@/lib/session'

const INVALID_UUID = '22P02'

/** A request or swap with the name of the person who made it, when both still exist */
export async function loadProposal<T extends { created_by: string | null }>(
  table: 'request' | 'swap_proposal',
  columns: string,
  id: string,
): Promise<{ proposal: T | null; creator: string | null }> {
  const { supabase } = await requireMember()
  const { data, error } = await supabase.from(table).select(columns).eq('id', id).maybeSingle()
  if (error && error.code !== INVALID_UUID) throw new Error(`Could not load: ${error.message}`)
  const proposal = data as T | null
  if (!proposal?.created_by) return { proposal, creator: null }

  const { data: creator, error: creatorError } = await supabase
    .from('profile')
    .select('name')
    .eq('id', proposal.created_by)
    .maybeSingle()
  if (creatorError) throw new Error(`Could not load sender: ${creatorError.message}`)
  return { proposal, creator: creator?.name ?? null }
}
