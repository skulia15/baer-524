import { expect, it } from 'vitest'
import { swipeDirection } from './use-swipe'

it('only counts clearly horizontal movement as a swipe', () => {
  expect(swipeDirection(-120, 20)).toBe('left')
  expect(swipeDirection(120, -20)).toBe('right')
  expect(swipeDirection(80, 300)).toBeNull() // scrolling at a slant
  expect(swipeDirection(100, 70)).toBeNull()
  expect(swipeDirection(30, 0)).toBeNull()
})
