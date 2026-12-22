import 'server-only'

export const GENERIC_ERROR = 'Eitthvað fór úrskeiðis. Reyndu aftur.'

/** Logs a database error and returns what to show the user, who can't act on its details */
export function dbError(context: string, error: unknown): { error: string } {
  console.error(`[${context}]`, error)
  return { error: GENERIC_ERROR }
}

const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'Rangt netfang eða lykilorð',
  email_exists: 'Þetta netfang er þegar skráð. Prófaðu að skrá þig inn.',
  user_already_exists: 'Þetta netfang er þegar skráð. Prófaðu að skrá þig inn.',
  same_password: 'Nýja lykilorðið þarf að vera annað en það gamla',
  weak_password: 'Lykilorðið er of einfalt. Veldu lengra lykilorð.',
  email_address_invalid: 'Netfangið er ekki gilt',
  validation_failed: 'Netfangið er ekki gilt',
  over_request_rate_limit: 'Of margar tilraunir. Bíddu í smástund og reyndu aftur.',
}

export function authError(error: { code?: string }): { error: string } {
  const message = error.code && AUTH_ERRORS[error.code]
  return message ? { error: message } : dbError('auth', error)
}
