import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DEFAULT_STYLE, persistStyle, readStoredStyle } from '../features/theme/themeSlice'

/**
 * Одноразовая подсказка: по умолчанию включена «Классика», стиль можно сменить.
 * Показывается, пока пользователь ни разу не выбирал стиль.
 */
export default function AppearanceHint() {
  const [visible, setVisible] = useState(() => readStoredStyle() === null)

  if (!visible) {
    return null
  }

  const dismiss = () => {
    // «Скрыть» фиксирует текущий стиль, чтобы подсказка больше не появлялась
    persistStyle(DEFAULT_STYLE)
    setVisible(false)
  }

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-100 sm:flex-row sm:items-center sm:justify-between">
      <p>
        Сейчас включён стиль «Классика». Если хочется теплее — включите «Бумагу»
        в настройках.
      </p>
      <div className="flex shrink-0 gap-2">
        <Link to="/settings" className="btn btn-secondary px-3 py-1.5">
          Настройки
        </Link>
        <button type="button" className="btn btn-secondary px-3 py-1.5" onClick={dismiss}>
          Скрыть
        </button>
      </div>
    </div>
  )
}
