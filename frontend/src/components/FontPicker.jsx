import { fontOptions, fontStack } from '../utils/appearance'

const inheritOption = {
  value: 'inherit',
  label: 'Как у вас по умолчанию',
  hint: 'Шрифт из профиля',
}

/**
 * Выбор шрифта текста: набор кнопок-радио.
 * @param {object} props
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.includeInherit] добавить вариант «как по умолчанию»
 * @param {string} [props.label]
 */
export default function FontPicker({ value, onChange, includeInherit = false, label = 'Шрифт текста' }) {
  const options = includeInherit ? [inheritOption, ...fontOptions] : fontOptions

  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value === option.value

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={`rounded-md border px-3 py-2 text-left transition-colors ${
              active
                ? 'border-sky-700 bg-sky-50 text-sky-900 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-200'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
            onClick={() => onChange(option.value)}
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
            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
              {option.hint}
            </span>
          </button>
        )
      })}
    </div>
  )
}
