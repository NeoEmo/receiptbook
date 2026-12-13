export const blockDurations = [
  { value: '1', label: '1 день', days: 1 },
  { value: '7', label: '7 дней', days: 7 },
  { value: '30', label: '30 дней', days: 30 },
  { value: 'forever', label: 'Бессрочно', days: null },
]

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Момент окончания блокировки для `UserBlockDTO.until` (`null` — бессрочно).
 * @param {number|null|undefined} days количество дней
 * @param {number} [now] текущее время в миллисекундах (для тестов)
 * @returns {string|null} ISO-строка или null
 */
export function blockUntil(days, now = Date.now()) {
  if (!days) {
    return null
  }

  return new Date(now + days * DAY_MS).toISOString()
}

/**
 * Пользователь заблокирован? Сервер отдаёт `enabled = false`.
 * @param {{enabled?: boolean}|null|undefined} user
 * @returns {boolean}
 */
export function isUserBlocked(user) {
  return Boolean(user) && user.enabled === false
}
