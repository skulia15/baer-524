import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Signs out an account that has no profile (removed, or never invited) and says why.
// A page cannot do this itself: only route handlers may clear the session cookies.
export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) {
    const { data, error } = await supabase
      .from('profile')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()
    // Following this link must not sign out a real member
    if (data || error) return NextResponse.redirect(new URL('/dagatal', request.url))
    await supabase.auth.signOut({ scope: 'local' })
  }
  return NextResponse.redirect(new URL('/login?error=no_access', request.url))
}
