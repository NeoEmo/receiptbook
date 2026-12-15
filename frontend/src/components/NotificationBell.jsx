import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../api/notificationsApi'
import { notificationPanelPosition, unreadBadgeText } from '../utils/notifications'
import NotificationItem from './NotificationItem'

function BellIcon({ className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V10a6 6 0 10-12 0v4.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 11-6 0"
      />
    </svg>
  )
}

/**
 * Колокольчик в шапке: бейдж непрочитанных и панель с последними уведомлениями.
 * Счётчик опрашивается раз в минуту и обновляется при возврате фокуса.
 *
 * Панель рендерится в портал и позиционируется `fixed` по кнопке: на телефоне
 * колокольчик стоит левее центра, и обычный `absolute right-0` уводил панель
 * за левый край экрана.
 */
export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const buttonRef = useRef(null)
  const panelRef = useRef(null)

  const unreadQuery = useGetUnreadCountQuery(undefined, {
    pollingInterval: 60000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  })
  const listQuery = useGetNotificationsQuery(
    { page: 1, size: 5 },
    { skip: !open },
  )
  const [markRead, { isLoading: isMarking }] = useMarkNotificationReadMutation()
  const [markAll, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation()

  const badge = unreadBadgeText(unreadQuery.data?.count)

  const toggleOpen = () => {
    if (open) {
      setOpen(false)
      return
    }

    const rect = buttonRef.current?.getBoundingClientRect()

    if (!rect) {
      return
    }

    setPosition(
      notificationPanelPosition(rect, {
        width: window.innerWidth,
        height: window.innerHeight,
      }),
    )
    setOpen(true)
  }

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const close = () => setOpen(false)

    const handlePointerDown = (event) => {
      if (
        !panelRef.current?.contains(event.target) &&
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
    // скролл страницы закрывает панель; скролл списка внутри неё — нет
    window.addEventListener('scroll', close)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close)
    }
  }, [open])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="relative inline-flex items-center text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        aria-label={badge ? `Уведомления, непрочитанных: ${badge}` : 'Уведомления'}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={toggleOpen}
      >
        <BellIcon />
        {badge ? (
          <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold leading-none text-white">
            {badge}
          </span>
        ) : null}
      </button>

      {open && position
        ? createPortal(
            <div
              ref={panelRef}
              style={{
                top: position.top,
                left: position.left,
                width: position.width,
                maxHeight: position.maxHeight,
              }}
              className="fixed z-50 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Уведомления
                </span>
                <button
                  type="button"
                  className="text-xs text-sky-700 hover:text-sky-900 disabled:opacity-50 dark:text-sky-400 dark:hover:text-sky-300"
                  disabled={isMarkingAll || !unreadQuery.data?.count}
                  onClick={() => markAll()}
                >
                  Прочитать все
                </button>
              </div>

              {listQuery.isLoading ? (
                <p className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Загружаем…
                </p>
              ) : null}

              {listQuery.error ? (
                <p className="px-4 py-6 text-center text-sm text-red-700 dark:text-red-300">
                  Не удалось загрузить уведомления
                </p>
              ) : null}

              {!listQuery.isLoading && !listQuery.error && listQuery.data?.items?.length ? (
                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                  {listQuery.data.items.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      isMarking={isMarking}
                      onRead={(id) => markRead(id)}
                      onNavigate={() => setOpen(false)}
                    />
                  ))}
                </ul>
              ) : null}

              {!listQuery.isLoading && !listQuery.error && !listQuery.data?.items?.length ? (
                <p className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Уведомлений пока нет
                </p>
              ) : null}

              <div className="border-t border-slate-200 px-4 py-2 text-center dark:border-slate-800">
                <Link to="/notifications" className="text-sm" onClick={() => setOpen(false)}>
                  Все уведомления
                </Link>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
