import { useEffect, useRef, useState } from 'react'
import { fontOptions, fontStack, serverFontOption } from '../utils/appearance'
import { catalogByCategory } from '../utils/fontCatalog'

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
          option.value === 'inherit' || option.value === 'server'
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
 *
 * Автору доступны только три серверных пресета (их видит и DTO), читателю —
 * весь каталог «Шрифты 2.0», который хранится в браузере.
 *
 * @param {object} props
 * @param {string} props.value текущее значение или `inherit`
 * @param {(value: string) => void} props.onChange
 * @param {string} props.label подпись кнопки и меню
 * @param {boolean} [props.includeInherit] показывать «как у вас по умолчанию»
 * @param {boolean} [props.catalog] показать каталог шрифтов вместо трёх пресетов
 * @param {string} [props.hint] подпись внизу меню
 */
export default function FontMenu({
  value,
  onChange,
  label,
  includeInherit = true,
  catalog = false,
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

  const systemOptions = [
    ...(includeInherit ? [inheritOption] : []),
    ...(catalog ? [serverFontOption] : []),
    ...fontOptions,
  ]

  const groups = catalog
    ? [
        { key: 'system', label: 'Системные', options: systemOptions },
        ...catalogByCategory().map(({ key, label: groupLabel, fonts }) => ({
          key,
          label: groupLabel,
          options: fonts.map((font) => ({
            value: font.id,
            label: font.label,
            hint: font.hint,
          })),
        })),
      ]
    : [{ key: 'system', label: null, options: systemOptions }]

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
          className="absolute right-0 z-40 mt-2 max-h-[70vh] w-72 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          role="radiogroup"
          aria-label={label}
        >
          {groups.map((group) => (
            <div key={group.key}>
              {group.label ? (
                <p className="px-2 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {group.label}
                </p>
              ) : null}

              {group.options.map((option) => (
                <OptionButton
                  key={option.value}
                  option={option}
                  active={value === option.value}
                  onSelect={() => select(option.value)}
                />
              ))}
            </div>
          ))}

          <p className="px-2 pt-2 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
        </div>
      ) : null}
    </div>
  )
}
