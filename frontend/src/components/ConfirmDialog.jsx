import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Модалка подтверждения действия (например, удаления).
 * @param {object} props
 * @param {boolean} props.open показывать ли диалог
 * @param {string} props.title заголовок
 * @param {string} [props.description] пояснение
 * @param {string} [props.confirmLabel] подпись кнопки подтверждения
 * @param {string} [props.busyLabel] подпись кнопки во время запроса
 * @param {boolean} [props.isBusy] идёт запрос
 * @param {string} [props.error] текст ошибки
 * @param {() => void} props.onConfirm подтвердить
 * @param {() => void} props.onCancel закрыть
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Удалить',
  busyLabel = 'Удаляем…',
  isBusy = false,
  error,
  onConfirm,
  onCancel,
}) {
  const panelRef = useRef(null)
  const cancelRef = useRef(null)
  const previouslyFocusedRef = useRef(null)

  useEffect(() => {
    if (!open) {
      return undefined
    }

    previouslyFocusedRef.current = document.activeElement
    cancelRef.current?.focus()

    // фон не должен прокручиваться под модалкой
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel()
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
  }, [open, onCancel])

  if (!open) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="presentation"
      onClick={onCancel}
    >
      <div
        ref={panelRef}
        className="card dialog-panel max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="card-body space-y-4">
          <h2 id="confirm-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>

          {description ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">{description}</p>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              ref={cancelRef}
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isBusy}
            >
              Отмена
            </button>
            <button
              type="button"
              className="btn bg-red-700 text-white hover:bg-red-800 disabled:opacity-60"
              onClick={onConfirm}
              disabled={isBusy}
            >
              {isBusy ? busyLabel : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
