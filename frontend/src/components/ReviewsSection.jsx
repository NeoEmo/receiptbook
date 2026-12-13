import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import {
  useCreateBookReviewMutation,
  useCreateRecipeReviewMutation,
  useDeleteBookReviewMutation,
  useDeleteRecipeReviewMutation,
  useGetBookReviewsQuery,
  useGetRecipeReviewsQuery,
  useUpdateBookReviewMutation,
  useUpdateRecipeReviewMutation,
} from '../api/reviewsApi'
import ConfirmDialog from './ConfirmDialog'
import EmptyState from './EmptyState'
import ErrorBanner from './ErrorBanner'
import Pagination from './Pagination'
import Spinner from './Spinner'
import StarInput from './StarInput'
import StarRating from './StarRating'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { useOwnReview } from '../hooks/useOwnReview'
import { getApiErrorMessage } from '../utils/errors'
import { formatDateTime, plural } from '../utils/format'
import { canManageReview, isOwnReview } from '../utils/reviews'

const PAGE_SIZE = 5
const MAX_TEXT = 2000
const EMPTY_FORM = { rating: 0, text: '' }

function ReviewItem({ review, user, onDelete }) {
  const own = isOwnReview(review, user)

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
              {review.authorName || 'Пользователь'}
            </span>
            {own ? <span className="badge badge-link">Ваш отзыв</span> : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <StarRating value={review.rating} showValue={false} />
            <span>{formatDateTime(review.createdAt)}</span>
          </div>
        </div>

        {canManageReview(review, user) ? (
          <button
            type="button"
            className="text-xs text-red-700 underline-offset-2 hover:underline dark:text-red-400"
            onClick={() => onDelete(review)}
          >
            Удалить
          </button>
        ) : null}
      </div>

      {review.text ? (
        <p className="mt-2 whitespace-pre-line text-sm text-slate-700 dark:text-slate-200">
          {review.text}
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-400 dark:text-slate-500">Без текста</p>
      )}
    </li>
  )
}

/**
 * Блок отзывов и рейтинга для книги или рецепта.
 * @param {object} props
 * @param {'book'|'recipe'} props.kind
 * @param {number|string} props.targetId
 * @param {number|undefined} props.authorId автор книги/рецепта
 * @param {number} [props.reviewCount] количество отзывов
 * @param {boolean} [props.isPublic] доступны ли отзывы (бэкенд отдаёт их только для публичных книг)
 */
export default function ReviewsSection({
  kind,
  targetId,
  authorId,
  reviewCount = 0,
  isPublic = true,
}) {
  const dispatch = useDispatch()
  const location = useLocation()
  const user = useCurrentUser()
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const isBook = kind === 'book'
  const targetKey = isBook ? { bookId: targetId } : { recipeId: targetId }
  const isAuthor = Boolean(user && authorId != null && user.id === authorId)

  const bookQuery = useGetBookReviewsQuery(
    { bookId: targetId, page, size: PAGE_SIZE },
    { skip: !isBook || !targetId || !isPublic },
  )
  const recipeQuery = useGetRecipeReviewsQuery(
    { recipeId: targetId, page, size: PAGE_SIZE },
    { skip: isBook || !targetId || !isPublic },
  )
  const query = isBook ? bookQuery : recipeQuery

  const { ownReview, isScanning, setOwnReview, reload } = useOwnReview({
    kind,
    targetId,
    userId: isAuthor ? undefined : user?.id,
    enabled: isPublic,
  })

  const [createBookReview, createBookState] = useCreateBookReviewMutation()
  const [createRecipeReview, createRecipeState] = useCreateRecipeReviewMutation()
  const [updateBookReview, updateBookState] = useUpdateBookReviewMutation()
  const [updateRecipeReview, updateRecipeState] = useUpdateRecipeReviewMutation()
  const [deleteBookReview, deleteBookState] = useDeleteBookReviewMutation()
  const [deleteRecipeReview, deleteRecipeState] = useDeleteRecipeReviewMutation()

  const createReview = isBook ? createBookReview : createRecipeReview
  const updateReview = isBook ? updateBookReview : updateRecipeReview
  const deleteReview = isBook ? deleteBookReview : deleteRecipeReview
  const createState = isBook ? createBookState : createRecipeState
  const updateState = isBook ? updateBookState : updateRecipeState
  const isDeleting = (isBook ? deleteBookState : deleteRecipeState).isLoading

  // при переходе на другую книгу/рецепт компонент не размонтируется — сбрасываем локальное состояние
  useEffect(() => {
    setPage(1)
    setForm(EMPTY_FORM)
    setFormError('')
    setDeleteTarget(null)
  }, [kind, targetId])

  // нашли свой отзыв — подставляем его в форму редактирования
  useEffect(() => {
    if (ownReview) {
      setForm({ rating: ownReview.rating ?? 0, text: ownReview.text ?? '' })
    }
  }, [ownReview])

  // после удаления последнего отзыва на странице возвращаемся на первую
  useEffect(() => {
    if (query.data && page > 1 && page > (query.data.totalPages ?? 1)) {
      setPage(1)
    }
  }, [page, query.data])

  const reviews = query.data?.items ?? []
  const total = query.data?.total ?? reviewCount

  // бэкенд отдаёт отзывы только для публичных книг, для приватных — 404:
  // в этом случае блок просто не показываем, а не пугаем красным баннером
  if (!isPublic || query.error?.status === 404) {
    return null
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!form.rating || form.rating <= 0) {
      setFormError('Поставьте оценку от 0,5 до 5')
      return
    }

    if (form.text.length > MAX_TEXT) {
      setFormError(`Текст отзыва не должен быть длиннее ${MAX_TEXT} символов`)
      return
    }

    const body = { ...targetKey, rating: form.rating, text: form.text.trim() || null }
    setIsSubmitting(true)

    try {
      if (ownReview) {
        const updated = await updateReview({ id: ownReview.id, ...body }).unwrap()
        setOwnReview(updated)
        setForm({ rating: updated.rating ?? 0, text: updated.text ?? '' })
        dispatch(pushToast('Отзыв обновлён'))
      } else {
        const created = await createReview(body).unwrap()
        setOwnReview(created)
        setForm({ rating: created.rating ?? 0, text: created.text ?? '' })
        dispatch(pushToast('Спасибо за отзыв!'))
      }
    } catch (apiError) {
      setFormError(getApiErrorMessage(apiError))

      if (apiError?.status === 409) {
        // отзыв уже существует, но мы его не увидели при сканировании — попробуем ещё раз
        reload()
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) {
      return
    }

    setDeleteError('')

    try {
      await deleteReview({ id: deleteTarget.id, ...targetKey }).unwrap()
      dispatch(pushToast('Отзыв удалён'))

      if (ownReview?.id === deleteTarget.id) {
        setOwnReview(null)
        setForm(EMPTY_FORM)
      }

      setDeleteTarget(null)
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError))
    }
  }

  const loginLink = (
    <Link
      to="/login"
      state={{
        from: `${location.pathname}${location.search}`,
        message: 'Войдите, чтобы оставить отзыв',
      }}
    >
      Войдите
    </Link>
  )

  return (
    <section className="mt-8">
      <div className="mb-3">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Отзывы</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {total > 0
            ? `${total} ${plural(total, 'отзыв', 'отзыва', 'отзывов')}`
            : 'Пока никто не оставил отзыв'}
        </p>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          {isAuthor ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Вы автор — оценивать собственные книги и рецепты нельзя.
            </p>
          ) : null}

          {!user && !isAuthor ? (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {loginLink}, чтобы поставить оценку и написать отзыв. Читать отзывы можно и без входа.
            </p>
          ) : null}

          {user && !isAuthor ? (
            isScanning ? (
              <Spinner label="Проверяем, есть ли ваш отзыв…" />
            ) : (
              <form className="space-y-3" onSubmit={handleSubmit} noValidate>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {ownReview ? 'Ваш отзыв' : 'Оставить отзыв'}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Оценка ставится полузвёздами, текст необязателен.
                  </p>
                </div>

                <StarInput
                  value={form.rating}
                  disabled={isSubmitting || createState.isLoading || updateState.isLoading}
                  onChange={(value) => {
                    setForm((previous) => ({ ...previous, rating: value }))
                    setFormError('')
                  }}
                />

                <textarea
                  className="input"
                  rows={3}
                  maxLength={MAX_TEXT}
                  placeholder="Что понравилось или не понравилось?"
                  value={form.text}
                  onChange={(event) => {
                    setForm((previous) => ({ ...previous, text: event.target.value }))
                    setFormError('')
                  }}
                />

                {formError ? (
                  <p
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                  >
                    {formError}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSubmitting || createState.isLoading || updateState.isLoading}
                  >
                    {isSubmitting
                      ? 'Сохраняем…'
                      : ownReview
                        ? 'Сохранить отзыв'
                        : 'Отправить отзыв'}
                  </button>

                  {ownReview ? (
                    <button
                      type="button"
                      className="btn btn-secondary text-red-700 dark:text-red-400"
                      disabled={isSubmitting}
                      onClick={() => {
                        setDeleteError('')
                        setDeleteTarget(ownReview)
                      }}
                    >
                      Удалить отзыв
                    </button>
                  ) : null}
                </div>
              </form>
            )
          ) : null}
        </div>
      </div>

      <ErrorBanner error={query.error} onRetry={query.refetch} />

      {query.isLoading ? <Spinner /> : null}

      {!query.isLoading && !query.error && reviews.length > 0 ? (
        <div className="card">
          <ul className="divide-y divide-slate-100 px-4 dark:divide-slate-800 sm:px-6">
            {reviews.map((review) => (
              <ReviewItem
                key={review.id}
                review={review}
                user={user}
                onDelete={(target) => {
                  setDeleteError('')
                  setDeleteTarget(target)
                }}
              />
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

      {!query.isLoading && !query.error && reviews.length === 0 ? (
        <div className="card">
          <EmptyState title="Отзывов пока нет" description="Станьте первым, кто оценит этот материал." />
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить отзыв?"
        description={
          deleteTarget
            ? `Отзыв ${deleteTarget.authorName || 'пользователя'} будет удалён без возможности восстановления.`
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
    </section>
  )
}
