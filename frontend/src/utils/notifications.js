/**
 * Подпись бейджа непрочитанных уведомлений.
 * @param {number|null|undefined} count
 * @returns {string} пустая строка, число или «99+»
 */
export function unreadBadgeText(count) {
  const value = Number(count) || 0

  if (value <= 0) {
    return ''
  }

  return value > 99 ? '99+' : String(value)
}

/**
 * Позиция выпадающей панели уведомлений относительно вьюпорта.
 * Панель фиксированная, поэтому её края нужно зажать в пределах экрана:
 * на телефоне колокольчик стоит левее центра и `right-0` уводит её за левый край.
 *
 * @param {{left: number, bottom: number}} rect кнопка-колокольчик
 * @param {{width: number, height: number}} viewport
 * @returns {{top: number, left: number, width: number, maxHeight: number}}
 */
export function notificationPanelPosition(rect, viewport) {
  const width = Math.min(320, viewport.width - 16)
  const left = Math.max(8, Math.min(rect.left, viewport.width - width - 8))
  const top = rect.bottom + 6
  const maxHeight = Math.max(120, viewport.height - top - 8)

  return { top, left, width, maxHeight }
}

// Заметка: держим в одном модуле с уведомлениями, чтобы не тащить UI в тесты.

const TARGET_PATHS = {
  BOOK: '/books/',
  RECIPE: '/recipes/',
  PROPOSAL: '/proposals/',
  RECIPE_DRAFT: '/recipe-drafts/',
}

/**
 * Куда ведёт уведомление. `COMMENT` пока без маршрута: комментарии живут
 * внутри предложения, а его id в уведомлении не передаётся.
 * @param {{targetType?: string|null, targetId?: number|null}} notification
 * @returns {string|null}
 */
export function notificationHref(notification) {
  const base = TARGET_PATHS[notification?.targetType]

  if (!base || notification.targetId == null) {
    return null
  }

  return `${base}${notification.targetId}`
}

