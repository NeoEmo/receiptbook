import { formatInstant } from '../utils/format'
import { notificationTypeLabels } from '../utils/labels'

/**
 * Одна запись в списке уведомлений.
 * В DTO нет ссылки на объект, поэтому уведомление не кликабельно.
 * @param {object} props
 * @param {object} props.notification запись из `GET /api/notifications`
 * @param {(id: number) => void} [props.onRead] отметить прочитанным
 * @param {boolean} [props.isMarking] запрос на отметку в процессе
 */
export default function NotificationItem({ notification, onRead, isMarking = false }) {
  const unread = !notification.readAt
  const typeLabel = notificationTypeLabels[notification.type] ?? 'Уведомление'

  return (
    <li
      className={`px-4 py-3 ${
        unread ? 'bg-sky-50/70 dark:bg-sky-500/10' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {typeLabel}
            {unread ? <span className="ml-2 text-sky-700 dark:text-sky-300">новое</span> : null}
          </p>
          <p
            className={`mt-1 break-words text-sm ${
              unread
                ? 'font-medium text-slate-900 dark:text-slate-100'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {notification.payload}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {formatInstant(notification.createdAt)}
          </p>
        </div>

        {unread && onRead ? (
          <button
            type="button"
            className="btn btn-secondary shrink-0 px-2 py-1 text-xs"
            disabled={isMarking}
            onClick={() => onRead(notification.id)}
          >
            Прочитано
          </button>
        ) : null}
      </div>
    </li>
  )
}
