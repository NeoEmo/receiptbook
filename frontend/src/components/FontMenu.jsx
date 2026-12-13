import { useEffect, useRef, useState } from 'react'
import { fontOptions, fontStack } from '../utils/appearance'

const inheritOption = {
  value: 'inherit',
  label: 'Как у вас по умолчанию',
  hint: 'Шрифт из профиля',
}

function OptionButton({ option, active, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      className={`w-full rounded-md px-2 py-1.5 text-left transition-colors ${
        active
          ? 'bg-sky-50 text-sky-900 dark:bg-sky-500/15 dark:text-sky-200'
          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
      onClick={onSelect}
    >
      <span
        className="block text-sm font-medium"
        style={
          option.value === 'inherit' || option.value === 'default'
            ? undefined
            : { fontFamily: fontStack(option.value) }
        }
      >
        {option.label}
      </span>
      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{option.hint}</span>
    </button>
  )
}

/**
 * Компактное меню «Aa» в шапке книги или рецепта: шрифт только для этой страницы.
 * @param {object} props
 * @param {string} props.value текущее значение или `inherit`
 * @param {(value: string) => void} props.onChange
 * @param {string} props.label подпись кнопки и меню
 * @param {boolean} [props.includeInherit] показывать «как у вас по умолчанию»
 * @param {string} [props.hint] подпись внизу меню
 */
export default function FontMenu({
  value,
  onChange,
  label,
  includeInherit = true,
  hint = 'Сохраняется в этом браузере',
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const select = (nextValue) => {
    onChange(nextValue)
    setOpen(false)
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="btn btn-secondary px-2"
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className="text-sm font-semibold tracking-tight">Aa</span>
      </button>

      {open ? (
        <div
          className="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          role="radiogroup"
          aria-label={label}
        >
          <p className="px-2 pb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>

          {includeInherit ? (
            <OptionButton
              option={inheritOption}
              active={value === 'inherit'}
              onSelect={() => select('inherit')}
            />
          ) : null}

          {fontOptions.map((option) => (
            <OptionButton
              key={option.value}
              option={option}
              active={value === option.value}
              onSelect={() => select(option.value)}
            />
          ))}

          <p className="px-2 pt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
        </div>
      ) : null}
    </div>
  )
}
