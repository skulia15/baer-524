export const MIN_PASSWORD = 8
export const PASSWORD_ERROR = `Lykilorð verður að vera a.m.k. ${MIN_PASSWORD} stafir`
export const EMAIL_ERROR = 'Netfangið er ekki gilt'

/** Catches typos such as a missing '.is'; it does not prove the address exists */
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
