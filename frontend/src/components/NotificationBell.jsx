import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../api/notificationsApi'
import { unreadBadgeText } from '../utils/notifications'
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
 */
export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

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

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="relative inline-flex items-center text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        aria-label={badge ? `Уведомления, непрочитанных: ${badge}` : 'Уведомления'}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((previous) => !previous)}
      >
        <BellIcon />
        {badge ? (
          <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold leading-none text-white">
            {badge}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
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
        </div>
      ) : null}
    </div>
  )
}
