import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { useCreateDraftMutation, useDeleteDraftMutation, useGetDraftsQuery } from '../api/draftsApi'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import Pagination from '../components/Pagination'
import Spinner from '../components/Spinner'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePageParam } from '../hooks/usePageParam'
import { daysLeft } from '../utils/drafts'
import { getApiErrorMessage } from '../utils/errors'
import { formatDateTime, plural } from '../utils/format'

const PAGE_SIZE = 10

function daysLabel(days) {
  if (days === null) {
    return 'срок неизвестен'
  }

  if (days <= 0) {
    return 'удаляется сегодня'
  }

  return `осталось ${days} ${plural(days, 'день', 'дня', 'дней')}`
}

export default function RecipeDraftsPage() {
  const [page, setPage] = usePageParam()
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const { data, isLoading, isFetching, error, refetch } = useGetDraftsQuery({
    page,
    size: PAGE_SIZE,
  })
  const [createDraft, { isLoading: isCreating }] = useCreateDraftMutation()
  const [deleteDraft, { isLoading: isDeleting }] = useDeleteDraftMutation()

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useDocumentTitle('Черновики')

  const drafts = data?.items ?? []

  const handleCreate = async () => {
    try {
      const created = await createDraft().unwrap()
      dispatch(pushToast('Черновик создан'))
      navigate(`/recipe-drafts/${created.id}`)
    } catch (apiError) {
      dispatch(pushToast(getApiErrorMessage(apiError), 'error'))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) {
      return
    }

    setDeleteError('')

    try {
      await deleteDraft(deleteTarget.id).unwrap()
      dispatch(pushToast('Черновик удалён'))
      setDeleteTarget(null)

      if (drafts.length === 1 && page > 1) {
        setPage(page - 1)
      }
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError))
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Черновики</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Временное хранилище скриншотов рецептов. Живёт 31 день, за 7 дней до удаления
            придёт уведомление.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary self-start sm:self-auto"
          disabled={isCreating}
          onClick={handleCreate}
        >
          {isCreating ? 'Создаём…' : 'Создать черновик'}
        </button>
      </div>

      <ErrorBanner error={error} onRetry={refetch} />

      {isLoading ? <Spinner /> : null}

      {!isLoading && !error && drafts.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {drafts.map((draft) => {
              const screenshots = draft.screenshots ?? []
              const first = screenshots[0]
              const days = daysLeft(draft.expiresAt)

              return (
                <article key={draft.id} className="card card-hover overflow-hidden">
                  <Link to={`/recipe-drafts/${draft.id}`} className="block">
                    <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                      {first ? (
                        <img
                          src={first.url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                          Скриншотов пока нет
                        </div>
                      )}
                    </div>
                  </Link>

                  <div className="card-body space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/recipe-drafts/${draft.id}`}
                        className="font-semibold text-sky-700 dark:text-sky-400"
                      >
                        Черновик #{draft.id}
                      </Link>
                      <button
                        type="button"
                        className="shrink-0 text-xs text-red-700 underline-offset-2 hover:underline dark:text-red-400"
                        onClick={() => {
                          setDeleteError('')
                          setDeleteTarget(draft)
                        }}
                      >
                        Удалить
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {screenshots.length}{' '}
                      {plural(screenshots.length, 'скриншот', 'скриншота', 'скриншотов')} ·{' '}
                      {daysLabel(days)}
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Создан {formatDateTime(draft.createdAt)}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="mt-4">
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onChange={setPage}
              disabled={isFetching}
            />
          </div>
        </>
      ) : null}

      {!isLoading && !error && drafts.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Черновиков пока нет"
            description="Создайте черновик и загрузите скриншоты рецепта — они сохранятся на 31 день."
            action={
              <button
                type="button"
                className="btn btn-primary"
                disabled={isCreating}
                onClick={handleCreate}
              >
                Создать черновик
              </button>
            }
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить черновик?"
        description={
          deleteTarget
            ? `Черновик #${deleteTarget.id} и все его скриншоты будут удалены без возможности восстановления.`
            : ''
        }
        isBusy={isDeleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError('')
        }}
      />
    </div>
  )
}
