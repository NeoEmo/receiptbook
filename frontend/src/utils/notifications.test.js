import { describe, expect, it } from 'vitest'
import {
  notificationHref,
  notificationPanelPosition,
  unreadBadgeText,
} from './notifications'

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

describe('notificationPanelPosition', () => {
  it('зажимает панель по левому краю на телефоне', () => {
    const position = notificationPanelPosition(
      { left: 141, bottom: 44 },
      { width: 393, height: 873 },
    )

    expect(position.width).toBe(320)
    expect(position.left).toBe(65)
    expect(position.top).toBe(50)
    expect(position.right ?? position.left + position.width).toBeLessThanOrEqual(393 - 8)
  })

  it('не уходит за левый и правый край', () => {
    const leftEdge = notificationPanelPosition({ left: 4, bottom: 40 }, { width: 393, height: 873 })
    expect(leftEdge.left).toBe(8)

    const desktop = notificationPanelPosition({ left: 760, bottom: 40 }, { width: 1000, height: 700 })
    expect(desktop.left).toBe(672)
  })

  it('сужает панель на очень узком экране и ограничивает высоту', () => {
    const position = notificationPanelPosition(
      { left: 120, bottom: 300 },
      { width: 300, height: 420 },
    )

    expect(position.width).toBe(284)
    expect(position.maxHeight).toBe(120)
  })
})
