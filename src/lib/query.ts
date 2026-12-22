/** The rows of a Supabase list query. Throws on an error, so it never looks like "no rows" */
export function rows<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Query failed: ${result.error.message}`)
  return result.data as T
}
