import { describe, expect, it } from 'vitest'
import { notificationHref, unreadBadgeText } from './notifications'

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

describe('notificationHref', () => {
  it('ведёт к предложению, книге и рецепту', () => {
    expect(notificationHref({ targetType: 'PROPOSAL', targetId: 5 })).toBe('/proposals/5')
    expect(notificationHref({ targetType: 'BOOK', targetId: 2 })).toBe('/books/2')
    expect(notificationHref({ targetType: 'RECIPE', targetId: 7 })).toBe('/recipes/7')
    expect(notificationHref({ targetType: 'RECIPE_DRAFT', targetId: 9 })).toBe('/recipe-drafts/9')
  })

  it('не строит ссылку без типа, id или маршрута', () => {
    expect(notificationHref({ targetType: 'COMMENT', targetId: 3 })).toBeNull()
    expect(notificationHref({ targetType: 'BOOK', targetId: null })).toBeNull()
    expect(notificationHref({})).toBeNull()
    expect(notificationHref(null)).toBeNull()
  })
})
