import { useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  useCreateProposalCommentMutation,
  useDeleteProposalCommentMutation,
  useGetProposalCommentsQuery,
} from '../api/proposalsApi'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { getApiErrorMessage } from '../utils/errors'
import { formatInstant } from '../utils/format'
import ConfirmDialog from './ConfirmDialog'
import EmptyState from './EmptyState'
import ErrorBanner from './ErrorBanner'
import Pagination from './Pagination'
import Spinner from './Spinner'

const PAGE_SIZE = 20
const MAX_TEXT = 2000

function truncate(text) {
  const value = String(text ?? '')

  return value.length > 80 ? `${value.slice(0, 80)}…` : value
}

function canDeleteComment(comment, user) {
  return Boolean(user) && (comment.authorId === user.id || user.role === 'ADMIN')
}

/**
 * Комментарии к предложению: плоский список, ответ через `replyToCommentId`.
 * @param {{proposalId: number|string}} props
 */
export default function ProposalComments({ proposalId }) {
  const user = useCurrentUser()
  const dispatch = useDispatch()

  const [page, setPage] = useState(1)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const query = useGetProposalCommentsQuery(
    { proposalId, page, size: PAGE_SIZE },
    { skip: !proposalId },
  )
  const [createComment, { isLoading: isCreating }] = useCreateProposalCommentMutation()
  const [deleteComment, { isLoading: isDeleting }] = useDeleteProposalCommentMutation()

  const comments = query.data?.items ?? []

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const value = text.trim()

    if (!value) {
      setError('Напишите комментарий')
      return
    }

    try {
      await createComment({
        proposalId,
        text: value,
        replyToCommentId: replyTo?.id ?? null,
      }).unwrap()
      dispatch(pushToast('Комментарий добавлен'))
      setText('')
      setReplyTo(null)

      // новые комментарии в конце списка, поэтому переходим на последнюю страницу
      const total = (query.data?.total ?? 0) + 1
      setPage(Math.max(1, Math.ceil(total / PAGE_SIZE)))
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) {
      return
    }

    setDeleteError('')

    try {
      await deleteComment({ id: deleteTarget.id, proposalId }).unwrap()
      dispatch(pushToast('Комментарий удалён'))
      setDeleteTarget(null)
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError))
    }
  }

  return (
    <section className="mt-8">
      <h2 className="mb-3 text-xl font-semibold text-slate-900 dark:text-slate-100">Комментарии</h2>

      <div className="card mb-4">
        <form className="card-body space-y-3" onSubmit={handleSubmit} noValidate>
          {replyTo ? (
            <div className="flex items-start justify-between gap-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <p className="min-w-0">
                Ответ на <span className="font-medium">@{replyTo.authorName || 'пользователь'}</span>:{' '}
                {truncate(replyTo.text)}
              </p>
              <button
                type="button"
                className="shrink-0 text-sky-700 dark:text-sky-400"
                onClick={() => setReplyTo(null)}
              >
                Отменить
              </button>
            </div>
          ) : null}

          <textarea
            id="proposal-comment-input"
            className="input"
            rows={3}
            maxLength={MAX_TEXT}
            placeholder={replyTo ? 'Ваш ответ' : 'Напишите комментарий к предложению'}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError('')
            }}
          />

          {error ? (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn btn-primary" disabled={isCreating}>
              {isCreating ? 'Отправляем…' : replyTo ? 'Ответить' : 'Отправить'}
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              До {MAX_TEXT} символов
            </span>
          </div>
        </form>
      </div>

      <ErrorBanner error={query.error} onRetry={query.refetch} />

      {query.isLoading ? <Spinner /> : null}

      {!query.isLoading && !query.error && comments.length > 0 ? (
        <div className="card">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {comments.map((comment) => (
              <li key={comment.id} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      {comment.authorName || 'Пользователь'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatInstant(comment.createdAt)}
                    </p>
                  </div>

                  <div className="flex gap-3 text-xs">
                    <button
                      type="button"
                      className="text-sky-700 underline-offset-2 hover:underline dark:text-sky-400"
                      onClick={() => {
                        setReplyTo(comment)
                        setError('')
                        document
                          .getElementById('proposal-comment-input')
                          ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                      }}
                    >
                      Ответить
                    </button>
                    {canDeleteComment(comment, user) ? (
                      <button
                        type="button"
                        className="text-red-700 underline-offset-2 hover:underline dark:text-red-400"
                        onClick={() => {
                          setDeleteError('')
                          setDeleteTarget(comment)
                        }}
                      >
                        Удалить
                      </button>
                    ) : null}
                  </div>
                </div>

                {comment.replyToCommentId ? (
                  <p className="mt-1 rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                    @{comment.replyToAuthorName || 'пользователь'}:{' '}
                    {truncate(comment.replyToTextPreview)}
                  </p>
                ) : null}

                <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-700 dark:text-slate-200">
                  {comment.text}
                </p>
              </li>
            ))}
          </ul>

          <Pagination
            page={query.data?.page ?? page}
            totalPages={query.data?.totalPages ?? 0}
            onChange={setPage}
            disabled={query.isFetching}
          />
        </div>
      ) : null}

      {!query.isLoading && !query.error && comments.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Комментариев пока нет"
            description="Обсудите предложение с автором рецепта."
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить комментарий?"
        description="Комментарий будет удалён без возможности восстановления."
        isBusy={isDeleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError('')
        }}
      />
    </section>
  )
}
