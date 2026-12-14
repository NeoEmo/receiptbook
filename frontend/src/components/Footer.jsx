import { useCallback, useState } from 'react'
import FooterInfoDialog from './FooterInfoDialog'

const LINK_BUTTON_CLASS =
  'rounded px-1.5 py-0.5 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'

/**
 * Футер: название проекта и кнопки «О проекте» / «Контакты».
 * Кнопки открывают модалку, поэтому прямых ссылок на новые маршруты нет.
 */
export default function Footer() {
  const [section, setSection] = useState(null)
  const close = useCallback(() => setSection(null), [])

  return (
    <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
        <p>ReceiptBook — учебный нейро-проект</p>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className={LINK_BUTTON_CLASS}
            onClick={() => setSection('about')}
          >
            О проекте
          </button>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <button
            type="button"
            className={LINK_BUTTON_CLASS}
            onClick={() => setSection('contacts')}
          >
            Контакты
          </button>
        </div>
      </div>

      <FooterInfoDialog section={section} onClose={close} />
    </footer>
  )
}
