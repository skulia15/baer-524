import { expect, it } from 'vitest'
import { normalizePhone } from './phone'

it.each([
  ['555 1234', '5551234'],
  ['+354 555-1234', '5551234'],
  ['003545551234', '5551234'],
  ['3541234', '3541234'], // a local number that happens to start with 354
  ['', null],
  ['555 123', undefined],
])('normalizes %s', (input, expected) => {
  expect(normalizePhone(input)).toBe(expected)
})
