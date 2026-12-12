/**
 * Сколько секунд ждать после ответа 429.
 * Бэкенд присылает `Retry-After` в секундах; если заголовка нет — берём запасное значение.
 * @param {object} error ошибка RTK Query
 * @param {number} [fallback] запасное значение в секундах
 * @returns {number} положительное число секунд
 */
export function getRetryAfterSeconds(error, fallback = 60) {
  const header = error?.meta?.response?.headers?.get?.('Retry-After')
  const parsed = Number.parseInt(header ?? '', 10)

  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed
  }

  return fallback
}

/**
 * Проверяет, что ошибка — превышение лимита запросов.
 * @param {object} error ошибка RTK Query
 * @returns {boolean}
 */
export function isRateLimitError(error) {
  return error?.status === 429
}
