import { defaultFontOption, fontStack, serverFontOption } from '../utils/appearance'
import { catalogByCategory } from '../utils/fontCatalog'
import { useServerFonts } from '../hooks/useServerFonts'

const inheritOption = {
  value: 'inherit',
  label: 'Как у вас по умолчанию',
  hint: 'Шрифт из настроек',
}

const PREVIEW_TEXT = 'Съешь ещё этих мягких французских булок'

function FontButton({ option, active, onChange }) {
  const stack = fontStack(option.value)

  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
        active
          ? 'border-sky-700 bg-sky-50 text-sky-900 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-200'
          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
      onClick={() => onChange(option.value)}
    >
      <span className="block text-sm font-medium" style={stack ? { fontFamily: stack } : undefined}>
        {option.label}
      </span>
      <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
        {option.hint}
      </span>
    </button>
  )
}

function OptionGrid({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {options.map((option) => {
        const stack = fontStack(option.value)

        return (
          <div key={option.value}>
            <FontButton option={option} active={value === option.value} onChange={onChange} />
            <p
              className="mt-1 truncate px-1 text-xs text-slate-500 dark:text-slate-400"
              style={stack ? { fontFamily: stack } : undefined}
            >
              {PREVIEW_TEXT}
            </p>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Выбор шрифта текста.
 *
 * - По умолчанию (формы книги/рецепта) — только шрифты, разрешённые сервером
 *   (`GET /api/config/public` → `fontFamilies`).
 * - `catalog` — весь личный каталог «Шрифты 2.0» с группировкой по категориям.
 *
 * @param {object} props
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.includeInherit] добавить вариант «как по умолчанию»
 * @param {boolean} [props.includeServer] добавить вариант «как у книги»
 * @param {boolean} [props.catalog] показать весь локальный каталог
 * @param {string} [props.label]
 */
export default function FontPicker({
  value,
  onChange,
  includeInherit = false,
  includeServer = false,
  catalog = false,
  label = 'Шрифт текста',
}) {
  const serverFonts = useServerFonts()

  if (!catalog) {
    return (
      <div role="radiogroup" aria-label={label}>
        <OptionGrid options={serverFonts} value={value} onChange={onChange} />
      </div>
    )
  }

  const systemOptions = [
    ...(includeInherit ? [inheritOption] : []),
    ...(includeServer ? [serverFontOption] : []),
    defaultFontOption,
  ]

  const groups = [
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

  return (
    <div role="radiogroup" aria-label={label} className="space-y-4">
      {groups.map((group) => (
        <div key={group.key}>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {group.label}
          </p>
          <OptionGrid options={group.options} value={value} onChange={onChange} />
        </div>
      ))}
    </div>
  )
}
