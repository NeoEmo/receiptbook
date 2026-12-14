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

