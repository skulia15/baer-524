import { describe, expect, it } from 'vitest'
import { formatDays, personLabel, plural, statusLabel } from './booking-text'

it('plural uses the singular for 1 and 21 but not 11', () => {
  expect([1, 3, 11, 21].map((n) => plural(n, 'mál bíður', 'mál bíða'))).toEqual([
    '1 mál bíður',
    '3 mál bíða',
    '11 mál bíða',
    '21 mál bíður',
  ])
})

it('formatDays joins days in a row, also across New Year', () => {
  expect(formatDays(['2027-01-01', '2026-12-31', '2027-01-04'])).toBe(
    'fim 31. des – fös 1. jan, mán 4. jan',
  )
})

it('personLabel does not repeat a name that is also the household', () => {
  expect(personLabel('Óli', 'Óli')).toBe('Óli')
  expect(personLabel('Guðrún', 'Maggi')).toBe('Guðrún (Maggi)')
  expect(personLabel(null, 'Maggi')).toBe('Maggi')
})

describe('statusLabel', () => {
  it('says who has to answer', () => {
    const pending = { status: 'pending_own_head' as const, cancel_reason: null }
    expect(statusLabel(pending, 'Ketill')).toBe('Bíður svars: Ketill')
    expect(statusLabel(pending, null)).toBe('Bíður samþykkis í þinni fjölskyldu')
  })

  it('tells a withdrawn proposal from one that lapsed', () => {
    const cancelled = { status: 'cancelled' as const }
    expect(statusLabel({ ...cancelled, cancel_reason: null }, null)).toBe('Afturkallað')
    expect(statusLabel({ ...cancelled, cancel_reason: 'taken' }, null)).toBe(
      'Féll niður: dagarnir fóru til annarrar fjölskyldu',
    )
  })
})
