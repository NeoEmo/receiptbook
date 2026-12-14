import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export const FOOTER_LINKS = {
  github: 'https://github.com/NeoEmo/receiptbook',
  mail: 'mailto:ochenash14@gmail.com',
  telegram: 'https://t.me/ImLunev',
  hexlet: 'https://ru.hexlet.io/programs/ai-for-beginners',
  license: 'https://github.com/NeoEmo/receiptbook/blob/main/LICENSE',
}

const CONTACTS = [
  { label: 'Почта', value: 'ochenash14@gmail.com', href: FOOTER_LINKS.mail },
  { label: 'Telegram', value: '@ImLunev', href: FOOTER_LINKS.telegram, external: true },
  { label: 'GitHub', value: 'NeoEmo/receiptbook', href: FOOTER_LINKS.github, external: true },
]

function ExternalLink({ href, children, className }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  )
}

function AboutContent() {
  return (
    <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
      <p>
        Проект был сформирован в голове, техническое исполнение на средних и поздних этапах
        уже активно использовался OpenCode с агентом DeepSeek (default / low уровень). Проект
        был сделан в момент изучения ИИ модуля{' '}
        <ExternalLink href={FOOTER_LINKS.hexlet}>Хекслет</ExternalLink>. Строгая проверка тех
        частей, в которых я на данный момент не силён (Frontend часть в виде JavaScript и
        React, поздние этапы написания бэкенда Java и Spring Boot), доверена Claude Haiku 5.5
        (medium+ уровень).
      </p>
      <p>
        Так же в процессе я сам вникаю в некоторые процессы, но ввиду того, что не могу так
        много кода хранить в голове, это происходит достаточно долго. Вы тоже можете
        поучаствовать в этом — присылать свои ошибки на{' '}
        <a href={FOOTER_LINKS.mail}>почту</a> или в{' '}
        <ExternalLink href={FOOTER_LINKS.telegram}>телеграм</ExternalLink>. Проект полностью
        OpenSource (Apache License 2.0,{' '}
        <ExternalLink href={FOOTER_LINKS.github}>GitHub</ExternalLink>).
      </p>
    </div>
  )
}

const CONTACT_LINK_CLASS =
  'block rounded-md border border-slate-200 px-3 py-2 transition-colors hover:border-sky-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-sky-700 dark:hover:bg-slate-800'

function ContactsContent() {
  return (
    <ul className="space-y-2">
      {CONTACTS.map((contact) => {
        const content = (
          <>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {contact.label}
            </span>
            <span className="block text-sm font-medium">{contact.value}</span>
          </>
        )

        return (
          <li key={contact.label}>
            {contact.external ? (
              <ExternalLink href={contact.href} className={CONTACT_LINK_CLASS}>
                {content}
              </ExternalLink>
            ) : (
              <a href={contact.href} className={CONTACT_LINK_CLASS}>
                {content}
              </a>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

/**
 * Модалка футера: «О проекте» или «Контакты».
 * Отдельные маршруты не нужны — прямые ссылки на них требовали бы SPA-fallback на бэкенде.
 *
 * @param {object} props
 * @param {'about'|'contacts'|null} props.section
 * @param {() => void} props.onClose
 */
export default function FooterInfoDialog({ section, onClose }) {
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const previouslyFocusedRef = useRef(null)

  useEffect(() => {
    if (!section) {
      return undefined
    }

    previouslyFocusedRef.current = document.activeElement
    closeRef.current?.focus()

    // фон не должен прокручиваться под модалкой
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      if (event.key !== 'Tab' || !panelRef.current) {
        return
      }

      const focusable = Array.from(panelRef.current.querySelectorAll(FOCUSABLE))

      if (!focusable.length) {
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow

      if (previouslyFocusedRef.current instanceof HTMLElement) {
        previouslyFocusedRef.current.focus()
      }
    }
  }, [section, onClose])

  if (!section) {
    return null
  }

  const title = section === 'about' ? 'О проекте' : 'Контакты'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="card dialog-panel max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto text-left"
        role="dialog"
        aria-modal="true"
        aria-labelledby="footer-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="card-body space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2
              id="footer-dialog-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {title}
            </h2>
            <button
              ref={closeRef}
              type="button"
              className="-mr-1 -mt-1 rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Закрыть"
              onClick={onClose}
            >
              <CloseIcon />
            </button>
          </div>

          {section === 'about' ? <AboutContent /> : <ContactsContent />}
        </div>
      </div>
    </div>
  )
}
