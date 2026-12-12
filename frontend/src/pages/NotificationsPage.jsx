import { useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../api/notificationsApi'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import NotificationItem from '../components/NotificationItem'
import Pagination from '../components/Pagination'
import Spinner from '../components/Spinner'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePageParam } from '../hooks/usePageParam'
import { getApiErrorMessage } from '../utils/errors'
import { plural } from '../utils/format'
import { unreadBadgeText } from '../utils/notifications'

const PAGE_SIZE = 20

export default function NotificationsPage() {
  const [page, setPage] = usePageParam()
  const dispatch = useDispatch()
  const [error, setError] = useState('')

  useDocumentTitle('Уведомления')

  const { data, isLoading, isFetching, error: queryError, refetch } = useGetNotificationsQuery({
    page,
    size: PAGE_SIZE,
  })
  const unreadQuery = useGetUnreadCountQuery()
  const [markRead, { isLoading: isMarking }] = useMarkNotificationReadMutation()
  const [markAll, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation()

  const unread = unreadQuery.data?.count ?? 0

  const handleRead = async (id) => {
    setError('')

    try {
      await markRead(id).unwrap()
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
    }
  }

  const handleMarkAll = async () => {
    setError('')

    try {
      await markAll().unwrap()
      dispatch(pushToast('Все уведомления прочитаны'))
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Уведомления</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {unread > 0
              ? `Непрочитанных: ${unreadBadgeText(unread)}`
              : 'Все уведомления прочитаны'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary self-start sm:self-auto"
          disabled={isMarkingAll || unread === 0}
          onClick={handleMarkAll}
        >
          Прочитать все
        </button>
      </div>

      <ErrorBanner error={queryError ?? error} onRetry={queryError ? refetch : undefined} />

      {isLoading ? <Spinner /> : null}

      {!isLoading && !queryError && data?.items?.length ? (
        <div className="card overflow-hidden">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                isMarking={isMarking}
                onRead={handleRead}
              />
            ))}
          </ul>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onChange={setPage}
            disabled={isFetching}
          />
        </div>
      ) : null}

      {!isLoading && !queryError && !data?.items?.length ? (
        <div className="card">
          <EmptyState
            title="Уведомлений пока нет"
            description="Здесь появятся сообщения о предложениях к вашим рецептам и о со-авторстве."
          />
        </div>
      ) : null}

      {data?.total ? (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Всего: {data.total} {plural(data.total, 'уведомление', 'уведомления', 'уведомлений')}
        </p>
      ) : null}
    </div>
  )
}
