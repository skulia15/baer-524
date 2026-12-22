/** What a server action returns: `error` is ready to show to the user, in Icelandic */
export type ActionResult = { success: true; error?: undefined } | { success?: undefined; error: string }
