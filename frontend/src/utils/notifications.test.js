import { describe, expect, it } from 'vitest'
import { unreadBadgeText } from './notifications'

describe('unreadBadgeText', () => {
  it('скрывает бейдж без непрочитанных', () => {
    expect(unreadBadgeText(0)).toBe('')
    expect(unreadBadgeText(null)).toBe('')
    expect(unreadBadgeText(undefined)).toBe('')
    expect(unreadBadgeText(-3)).toBe('')
  })

  it('показывает число', () => {
    expect(unreadBadgeText(1)).toBe('1')
    expect(unreadBadgeText(42)).toBe('42')
    expect(unreadBadgeText(99)).toBe('99')
  })

  it('ограничивает большие значения', () => {
    expect(unreadBadgeText(100)).toBe('99+')
  })
})
