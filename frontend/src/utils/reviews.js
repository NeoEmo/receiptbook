/**
 * Утилиты для рейтингов и отзывов.
 */

const ratingFormatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/**
 * Приводит рейтинг к строке: 4 → «4», 4.25 → «4,25», пусто → «—».
 * @param {number|null|undefined} value
 * @returns {string}
 */
export function formatRating(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }

  return ratingFormatter.format(Number(value))
}

/**
 * Ширина заливки звёзд в процентах.
 * @param {number|null|undefined} value рейтинг 0–5
 * @returns {number} 0–100
 */
export function ratingPercent(value) {
  const rating = Math.min(5, Math.max(0, Number(value) || 0))

  return (rating / 5) * 100
}

/**
 * Отзыв принадлежит текущему пользователю.
 * @param {{authorId?: number}|null|undefined} review
 * @param {{id?: number}|null|undefined} user
 * @returns {boolean}
 */
export function isOwnReview(review, user) {
  return Boolean(review && user && review.authorId === user.id)
}

/**
 * Может ли пользователь удалить отзыв: свой или админ.
 * @param {{authorId?: number}|null|undefined} review
 * @param {{id?: number, role?: string}|null|undefined} user
 * @returns {boolean}
 */
export function canManageReview(review, user) {
  if (!review || !user) {
    return false
  }

  return review.authorId === user.id || user.role === 'ADMIN'
}

/**
 * Понятная подпись оценки для скринридера и подсказок.
 * @param {number} value
 * @returns {string}
 */
export function ratingLabel(value) {
  return `Оценка ${ratingFormatter.format(value)} из 5`
}
