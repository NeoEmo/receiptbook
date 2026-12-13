import { describe, expect, it } from 'vitest'
import { blockUntil, isUserBlocked } from './admin'

describe('blockUntil', () => {
  const now = Date.UTC(2026, 11, 13, 12, 0, 0)

  it('считает срок в днях', () => {
    expect(blockUntil(1, now)).toBe('2026-12-14T12:00:00.000Z')
    expect(blockUntil(30, now)).toBe('2027-01-12T12:00:00.000Z')
  })

  it('для бессрочной блокировки возвращает null', () => {
    expect(blockUntil(null, now)).toBeNull()
    expect(blockUntil(undefined, now)).toBeNull()
  })
})

describe('isUserBlocked', () => {
  it('смотрит на enabled', () => {
    expect(isUserBlocked({ enabled: false })).toBe(true)
    expect(isUserBlocked({ enabled: true })).toBe(false)
    expect(isUserBlocked(null)).toBe(false)
  })
})
