import {
  STYLE_CLASSIC,
  STYLE_PAPER,
  STYLE_PINE,
  STYLE_SAGE,
} from '../features/theme/themeSlice'

const styleOptions = [
  {
    value: STYLE_PAPER,
    label: 'Бумага',
    description: 'Тёплая бумага, зелёный акцент',
    preview: {
      light: { bg: '#f3ebd9', card: '#fbf6ea', accent: '#335536', text: '#403426' },
      dark: { bg: '#1d1810', card: '#2f271b', accent: '#6f9d64', text: '#e4d7bd' },
    },
  },
  {
    value: STYLE_CLASSIC,
    label: 'Классика',
    description: 'Мягкий серо-синий, синий акцент',
    preview: {
      light: { bg: '#e9eef4', card: '#fbfcfe', accent: '#0b6e99', text: '#28323e' },
      dark: { bg: '#131920', card: '#1e2630', accent: '#47a1c2', text: '#d7dfe8' },
    },
  },
  {
    value: STYLE_SAGE,
    label: 'Сад',
    description: 'Шалфейный фон, белые карточки',
    preview: {
      light: { bg: '#e6eee3', card: '#fdfdfb', accent: '#3b6f39', text: '#2c402c' },
      dark: { bg: '#142115', card: '#1f3020', accent: '#97c08f', text: '#dcecd8' },
    },
  },
  {
    value: STYLE_PINE,
    label: 'Хвойный лес',
    description: 'Насыщенный зелёный фон, солнечный лайм',
    preview: {
      light: { bg: '#d9e8d0', card: '#f7fcf2', accent: '#3b6a1d', text: '#203728' },
      dark: { bg: '#0a140e', card: '#14261b', accent: '#7fbc45', text: '#bfd7b3' },
    },
  },
]

function StylePreview({ colors }) {
  return (
    <span
      className="grid grid-cols-2 overflow-hidden rounded-md border border-slate-200 dark:border-slate-700"
      aria-hidden="true"
    >
      {[colors.light, colors.dark].map((palette, index) => (
        <span key={index} className="block p-2" style={{ backgroundColor: palette.bg }}>
          <span
            className="block h-1.5 w-6 rounded-full"
            style={{ backgroundColor: palette.accent }}
          />
          <span
            className="mt-1 block h-1 w-9 rounded-full"
            style={{ backgroundColor: palette.text, opacity: 0.4 }}
          />
          <span
            className="mt-1 block h-1 w-7 rounded-full"
            style={{ backgroundColor: palette.text, opacity: 0.25 }}
          />
          <span
            className="mt-2 block h-5 rounded"
            style={{ backgroundColor: palette.card }}
          />
        </span>
      ))}
    </span>
  )
}

/**
 * Выбор стиля оформления: карточки с превью светлой и тёмной версии.
 * @param {object} props
 * @param {'paper'|'classic'|'sage'|'pine'} props.value
 * @param {(value: 'paper'|'classic'|'sage'|'pine') => void} props.onChange
 */
export default function StylePicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Стиль оформления" className="grid gap-3 sm:grid-cols-2">
      {styleOptions.map((option) => {
        const active = value === option.value

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={`rounded-lg border p-2 text-left transition-colors ${
              active
                ? 'border-sky-700 bg-sky-50 ring-2 ring-sky-200 dark:border-sky-400 dark:bg-sky-500/15 dark:ring-sky-900'
                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
            }`}
            onClick={() => onChange(option.value)}
          >
            <StylePreview colors={option.preview} />
            <span className="mt-2 block text-sm font-medium text-slate-900 dark:text-slate-100">
              {option.label}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
              {option.description}
            </span>
          </button>
        )
      })}
    </div>
  )
}
