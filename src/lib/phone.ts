/** '555 1234' or '+354 555-1234' → '5551234', empty → null, anything else → undefined */
export function normalizePhone(input: string): string | null | undefined {
  const digits = input.replace(/\D/g, '').replace(/^(00)?354(?=\d{7}$)/, '')
  if (!digits) return null
  return digits.length === 7 ? digits : undefined
}
export const PHONE_ERROR = 'Símanúmer verður að vera 7 tölustafir'
