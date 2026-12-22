// Carries the invite token across the round trip to Google
export const INVITE_COOKIE = 'invite_token'
export const CALLBACK_PATH = '/auth/callback'

const LOGIN_ERRORS = new Map([
  [
    'no_access',
    'Enginn aðgangur er skráður á þetta Google-netfang. Prófaðu annað netfang eða biddu fjölskylduna þína um boðshlekk.',
  ],
  [
    'invite_invalid',
    'Boðshlekkurinn hefur þegar verið notaður eða er útrunninn. Biddu um nýjan boðshlekk.',
  ],
  ['cancelled', 'Hætt var við innskráningu með Google.'],
  ['auth_callback_failed', 'Innskráning með Google tókst ekki. Reyndu aftur.'],
])

/** Text for the `?error=` code on the login page. Anyone can put anything in the address. */
export const loginError = (code: string | undefined) => LOGIN_ERRORS.get(code ?? '')

// The page to open after signing in, carried across the round trip to Google
export const NEXT_COOKIE = 'login_next'

/** Accepts only paths within the app, so a crafted link cannot send anyone elsewhere */
export function safeNext(next: string | null | undefined): string {
  if (!next?.startsWith('/')) return '/dagatal'
  // Let the URL parser judge: it also catches '//x', '/\\x' and tabs hidden between slashes
  const base = 'https://app.invalid'
  const url = URL.canParse(next, base) ? new URL(next, base) : null
  return url?.origin === base ? url.pathname + url.search + url.hash : '/dagatal'
}
