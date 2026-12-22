import { expect, it } from 'vitest'
import { safeNext } from './sign-in'

it('keeps paths in the app', () => {
  expect(safeNext('/tilkynningar/beidni/1?x=1')).toBe('/tilkynningar/beidni/1?x=1')
})

it.each([
  null,
  '',
  'https://evil.com',
  '//evil.com',
  '/\\evil.com',
  '/\t/evil.com',
  '/\n\\evil.com',
])('refuses %j', (next) => {
  expect(safeNext(next)).toBe('/dagatal')
})
