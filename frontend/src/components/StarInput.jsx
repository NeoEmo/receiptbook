import { useState } from 'react'
import { formatRating, ratingLabel, ratingPercent } from '../utils/reviews'

function StarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-6 w-6 shrink-0">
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

// Десять полузвёзд: 0.5, 1, 1.5, … 5
const OPTIONS = Array.from({ length: 10 }, (unused, index) => (index + 1) / 2)

/**
 * Выбор оценки полузвёздами.
 * @param {object} props
 * @param {number} props.value текущее значение 0–5
 * @param {(value: number) => void} props.onChange новое значение
 * @param {boolean} [props.disabled]
 */
export default function StarInput({ value = 0, onChange, disabled = false }) {
  const [preview, setPreview] = useState(null)
  const shown = preview ?? value
  const percent = ratingPercent(shown)

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Ваша оценка"
        className="relative inline-flex"
        onMouseLeave={() => setPreview(null)}
      >
        <Stars className="text-slate-300 dark:text-slate-600" />
        <span className="pointer-events-none absolute inset-0 overflow-hidden" style={{ width: `${percent}%` }}>
          <Stars className="text-amber-500" />
        </span>

        {OPTIONS.map((option, index) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            aria-label={ratingLabel(option)}
            title={ratingLabel(option)}
            disabled={disabled}
            className="absolute top-0 h-full w-[10%] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed"
            style={{ left: `${index * 10}%` }}
            onMouseEnter={() => setPreview(option)}
            onFocus={() => setPreview(option)}
            onBlur={() => setPreview(null)}
            onClick={() => onChange(option)}
          />
        ))}
      </div>

      <span className="text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200">
        {value > 0 ? formatRating(value) : 'не выбрана'}
      </span>

      {value > 0 && !disabled ? (
        <button
          type="button"
          className="text-xs text-slate-500 underline-offset-2 hover:underline dark:text-slate-400"
          onClick={() => onChange(0)}
        >
          Сбросить
        </button>
      ) : null}
    </div>
  )
}
