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
