import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const SCOPES = [
  { key: 'mine', label: 'Мои', hint: 'Свои книги и форки' },
  { key: 'collaborators', label: 'Со-авторские', hint: 'Книги, где вы со-автор' },
]

const MENU_WIDTH = 240
const MENU_GAP = 4

function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

/**
 * Шестерёнка рядом с вкладкой «Книги»: чекбоксы «Мои» и «Со-авторские».
 * Оба списка можно показывать одновременно, но хотя бы один должен остаться.
 *
 * Меню рендерится в портал: строка вкладок прокручивается по горизонтали,
 * и обычный absolute был бы обрезан её `overflow`.
 *
 * @param {object} props
 * @param {Array<'mine'|'collaborators'>} props.scopes
 * @param {(scopes: Array<'mine'|'collaborators'>) => void} props.onChange
 */
export default function BooksScopeMenu({ scopes, onChange }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)

  const close = () => setOpen(false)

  const toggleOpen = () => {
    if (open) {
      close()
      return
    }

    const rect = buttonRef.current?.getBoundingClientRect()

    if (!rect) {
      return
    }

    setPosition({
      top: rect.bottom + MENU_GAP,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - MENU_WIDTH - 8)),
    })
    setOpen(true)
  }

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const handlePointerDown = (event) => {
      if (
        !menuRef.current?.contains(event.target) &&
        !buttonRef.current?.contains(event.target)
      ) {
        close()
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        close()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  const toggle = (key, checked) => {
    const next = checked ? [...scopes, key] : scopes.filter((scope) => scope !== key)

    if (!next.length) {
      return
    }

    onChange(SCOPES.map((scope) => scope.key).filter((scope) => next.includes(scope)))
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        aria-label="Настроить список книг"
        title="Какие книги показывать"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={toggleOpen}
      >
        <GearIcon />
      </button>

      {open && position
        ? createPortal(
            <div
              ref={menuRef}
              style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
              className="fixed z-50 rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
              role="group"
              aria-label="Какие книги показывать"
            >
              <p className="px-2 pb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Показывать
              </p>

              {SCOPES.map((scope) => {
                const checked = scopes.includes(scope.key)
                const isLast = checked && scopes.length === 1

                return (
                  <label
                    key={scope.key}
                    className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-300 disabled:opacity-60 dark:border-slate-600"
                      checked={checked}
                      disabled={isLast}
                      onChange={(event) => toggle(scope.key, event.target.checked)}
                    />
                    <span>
                      <span className="block font-medium">{scope.label}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {scope.hint}
                      </span>
                    </span>
                  </label>
                )
              })}

              <p className="px-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                Хотя бы один список остаётся включённым
              </p>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
