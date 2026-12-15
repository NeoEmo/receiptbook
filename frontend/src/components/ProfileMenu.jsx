import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

function ChevronIcon({ open }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
    >
      <path d="M6 8l4 4 4-4" />
    </svg>
  )
}

const menuItemClassName =
  'block w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'

/**
 * Меню профиля в шапке: «Профиль», «Настройки», «Выйти».
 * @param {{name: string, onLogout: () => void}} props
 */
export default function ProfileMenu({ name, onLogout }) {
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

  const close = () => setOpen(false)

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="inline-flex min-w-0 max-w-16 items-center gap-1 text-slate-700 transition-colors hover:text-slate-900 sm:max-w-[12rem] dark:text-slate-300 dark:hover:text-white"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className="truncate">{name}</span>
        <ChevronIcon open={open} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <Link role="menuitem" to="/profile" className={menuItemClassName} onClick={close}>
            Профиль
          </Link>
          <Link role="menuitem" to="/settings" className={menuItemClassName} onClick={close}>
            Настройки
          </Link>
          <button
            type="button"
            role="menuitem"
            className="block w-full rounded-md px-3 py-2 text-left text-sm text-red-700 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
            onClick={() => {
              close()
              onLogout()
            }}
          >
            Выйти
          </button>
        </div>
      ) : null}
    </div>
  )
}
