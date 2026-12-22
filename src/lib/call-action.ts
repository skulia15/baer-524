import type { ActionResult } from '@/lib/result'
import { unstable_rethrow } from 'next/navigation'

/**
 * Calls a server action from a form. A lost connection makes the call throw, which would
 * leave the button stuck on "Vistar…", so it becomes an ordinary error result.
 */
export async function callAction<T extends object>(
  action: () => Promise<T>,
): Promise<T | Extract<ActionResult, { error: string }>> {
  try {
    return await action()
  } catch (err) {
    unstable_rethrow(err) // redirect() inside an action also arrives as a throw
    console.error(err)
    return { error: 'Náði ekki sambandi. Athugaðu netið og reyndu aftur.' }
  }
}
