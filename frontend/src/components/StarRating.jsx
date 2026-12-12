import { formatRating, ratingPercent } from '../utils/reviews'

function StarIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 ${className}`}
    >
      <path d="M10 1.6l2.47 5.01 5.53.8-4 3.9.95 5.5L10 14.2l-4.95 2.61.95-5.5-4-3.9 5.53-.8L10 1.6z" />
    </svg>
  )
}

function Stars({ className = '' }) {
  return (
    <span className={`flex ${className}`}>
      {[0, 1, 2, 3, 4].map((index) => (
        <StarIcon key={index} />
      ))}
    </span>
  )
}

/**
 * Показ рейтинга: пять звёзд с дробной заливкой, число и количество отзывов.
 * @param {object} props
 * @param {number} [props.value] рейтинг 0–5
 * @param {number} [props.count] количество отзывов
 * @param {boolean} [props.showValue] показывать число
 * @param {string} [props.className]
 */
export default function StarRating({ value = 0, count, showValue = true, className = '' }) {
  const rating = Number(value) || 0
  const percent = ratingPercent(rating)
  const label = `Рейтинг ${formatRating(rating)} из 5${count != null ? `, отзывов: ${count}` : ''}`

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`} aria-label={label}>
      <span className="relative inline-flex" aria-hidden="true">
        <Stars className="text-slate-300 dark:text-slate-600" />
        <span className="absolute inset-0 overflow-hidden" style={{ width: `${percent}%` }}>
          <Stars className="text-amber-500" />
        </span>
      </span>

      {showValue ? (
        <span className="text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200">
          {formatRating(rating)}
        </span>
      ) : null}

      {count != null ? (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ({count})
        </span>
      ) : null}
    </span>
  )
}
