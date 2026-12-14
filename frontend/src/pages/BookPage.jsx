import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDeleteBookMutation, useForkBookMutation, useGetBookQuery, useUpdateBookMutation } from '../api/booksApi'
import { useGetRecipesQuery } from '../api/recipesApi'
import ConfirmDialog from '../components/ConfirmDialog'
import CollaboratorsSection from '../components/CollaboratorsSection'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import FavoriteButton from '../components/FavoriteButton'
import FontMenu from '../components/FontMenu'
import IconImage from '../components/IconImage'
import Pagination from '../components/Pagination'
import RecipeList from '../components/RecipeList'
import ReviewsSection from '../components/ReviewsSection'
import Spinner from '../components/Spinner'
import StarRating from '../components/StarRating'
import TagList from '../components/TagList'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { usePageParam } from '../hooks/usePageParam'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFontSettings } from '../hooks/useFontSettings'
import { getApiErrorMessage } from '../utils/errors'
import { contentTypographyStyle, fontFromApi, fontToApi } from '../utils/appearance'
import { formatDateTime, plural } from '../utils/format'
import { labelOf, visibilityLabels } from '../utils/labels'
import { canDelete, canEdit, canFork } from '../utils/permissions'

const PAGE_SIZE = 10

function MetaRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-800 dark:text-slate-200">{value}</dd>
    </div>
  )
}

export default function BookPage() {
  const { id } = useParams()
  const [page, setPage] = usePageParam()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useCurrentUser()
  const fonts = useFontSettings()
  const fontOverride = fonts.settings.book?.[id] ?? 'inherit'
  const [isConfirmOpen, setConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [forkError, setForkError] = useState('')
  const [deleteBook, { isLoading: isDeleting }] = useDeleteBookMutation()
  const [forkBook, { isLoading: isForking }] = useForkBookMutation()
  const [updateBook] = useUpdateBookMutation()

  const bookQuery = useGetBookQuery(id)
  const recipesQuery = useGetRecipesQuery(
    {
      bookId: id,
      page,
      size: PAGE_SIZE,
      sort: 'createdAt,desc',
    },
    { skip: !bookQuery.isSuccess },
  )

  useDocumentTitle(bookQuery.data?.title)

  const handleDelete = async () => {
    setDeleteError('')

    try {
      await deleteBook(id).unwrap()
      dispatch(pushToast('Книга удалена'))
      navigate('/', { replace: true })
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError))
    }
  }

  const handleFork = async () => {
    if (!user) {
      navigate('/login', {
        state: {
          from: `/books/${id}`,
          message: 'Войдите, чтобы форкнуть книгу',
        },
      })
      return
    }

    setForkError('')

    try {
      const created = await forkBook(id).unwrap()
      dispatch(pushToast('Создана приватная копия книги'))
      navigate(`/books/${created.id}`)
    } catch (apiError) {
      setForkError(getApiErrorMessage(apiError))
    }
  }

  if (bookQuery.isLoading) {
    return <Spinner />
  }

  if (bookQuery.error) {
    if (bookQuery.error.status === 404) {
      return (
        <div className="card">
          <EmptyState
            title="Книга не найдена"
            description="Возможно, ссылка устарела, книгу удалили или у вас нет к ней доступа."
            action={
              <Link to="/" className="btn btn-secondary">
                Все книги
              </Link>
            }
          />
        </div>
      )
    }

    return (
      <div>
        <ErrorBanner error={bookQuery.error} onRetry={bookQuery.refetch} />
        <Link to="/" className="btn btn-secondary">
          Все книги
        </Link>
      </div>
    )
  }

  const book = bookQuery.data

  if (!book) {
    return null
  }

  const serverFont = fontFromApi(book.fontFamily)
  const bookFont = fonts.fontFor('book', id, serverFont)
  const canChangeFont = canEdit(book, user)
  // у автора показываем серверный шрифт (его видят все), у читателя — личное переопределение
  const fontMenuValue = canChangeFont ? serverFont : fontOverride

  const handleFontChange = async (value) => {
    if (!canChangeFont) {
      fonts.setEntityFont('book', id, value)
      return
    }

    try {
      await updateBook({ id, fontFamily: fontToApi(value) }).unwrap()
      fonts.setEntityFont('book', id, 'inherit')
      dispatch(pushToast('Шрифт книги сохранён'))
    } catch (apiError) {
      dispatch(pushToast(getApiErrorMessage(apiError), 'error'))
    }
  }

  return (
    <div>
      <nav
        aria-label="Хлебные крошки"
        className="mb-3 flex flex-wrap items-center gap-1 text-sm text-slate-500 dark:text-slate-400"
      >
        <Link to="/">Книги</Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 dark:text-slate-300">{book.title}</span>
      </nav>

      <header className="mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <IconImage kind="book" id={book.id} iconUrl={book.iconUrl} className="h-14 w-14" />
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{book.title}</h1>
          <span className="badge">{labelOf(visibilityLabels, book.visibility)}</span>
          {book.collaborator ? (
            <span className="badge" title="Вы со-автор этой книги">
              Со-автор
            </span>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Автор: {book.authorName || '—'} · {book.recipeCount}{' '}
              {plural(book.recipeCount, 'рецепт', 'рецепта', 'рецептов')}
            </p>
            <StarRating value={book.rating} count={book.reviewCount} />
            {book.forkedFromId ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Форк книги{' '}
                <Link to={`/books/${book.forkedFromId}`}>
                  «{book.forkedFromTitle || `#${book.forkedFromId}`}»
                </Link>
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <FontMenu
              value={fontMenuValue}
              label="Шрифт книги"
              includeInherit={!canChangeFont}
              catalog={!canChangeFont}
              hint={canChangeFont ? 'Сохраняется для всех читателей' : 'Сохраняется в этом браузере'}
              onChange={handleFontChange}
            />
            <FavoriteButton kind="book" id={book.id} favorite={Boolean(book.favorite)} />

            {canFork(book, user) ? (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isForking}
                onClick={handleFork}
              >
                {isForking ? 'Форкаем…' : 'Форкнуть'}
              </button>
            ) : null}

            {canEdit(book, user) ? (
              <Link to={`/books/${book.id}/edit`} className="btn btn-secondary">
                Редактировать
              </Link>
            ) : null}
            {canDelete(book, user) ? (
              <button
                type="button"
                className="btn bg-red-700 text-white hover:bg-red-800"
                onClick={() => setConfirmOpen(true)}
              >
                Удалить
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {forkError ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {forkError}
        </p>
      ) : null}

      <div
        style={contentTypographyStyle(
          bookFont,
          fonts.settings.size,
          fonts.settings.lineHeight,
        )}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Рецепты</h2>
            {canEdit(book, user) ? (
              <Link to={`/recipes/new?bookId=${book.id}`} className="btn btn-primary">
                Добавить рецепт
              </Link>
            ) : null}
          </div>

          <ErrorBanner error={recipesQuery.error} onRetry={recipesQuery.refetch} />

          {recipesQuery.isLoading ? <Spinner /> : null}

          {!recipesQuery.isLoading && !recipesQuery.error && recipesQuery.data?.items?.length ? (
            <div className="card">
              <RecipeList recipes={recipesQuery.data.items} />
              <Pagination
                page={recipesQuery.data.page}
                totalPages={recipesQuery.data.totalPages}
                onChange={setPage}
                disabled={recipesQuery.isFetching}
              />
            </div>
          ) : null}

          {!recipesQuery.isLoading && !recipesQuery.error && !recipesQuery.data?.items?.length ? (
            <div className="card">
              <EmptyState
                title="В книге пока нет рецептов"
                description="Рецепты появятся здесь, когда автор их добавит."
              />
            </div>
          ) : null}
        </section>

        <aside>
          <div className="card lg:sticky lg:top-6">
            <div className="card-body space-y-5 text-sm">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">О книге</h2>
                <p className="mt-2 whitespace-pre-line text-slate-600 dark:text-slate-300">
                  {book.description || 'Описание не указано.'}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Теги</h3>
                <div className="mt-2">
                  <TagList tags={book.tags} tab="books" />
                </div>
              </div>

              <dl className="space-y-2">
                <MetaRow label="Автор" value={book.authorName || '—'} />
                <MetaRow label="Видимость" value={labelOf(visibilityLabels, book.visibility)} />
                <MetaRow label="Создана" value={formatDateTime(book.createdAt)} />
                <MetaRow label="Обновлена" value={formatDateTime(book.updatedAt)} />
                {book.createdByName ? <MetaRow label="Создал(а)" value={book.createdByName} /> : null}
                {book.updatedByName ? <MetaRow label="Изменил(а)" value={book.updatedByName} /> : null}
              </dl>
            </div>
          </div>
        </aside>
      </div>

      <CollaboratorsSection book={book} />

      <ReviewsSection
        key={`book-${book.id}`}
        kind="book"
        targetId={book.id}
        authorId={book.authorId}
        reviewCount={book.reviewCount}
        isPublic={book.visibility === 'PUBLIC'}
      />
      </div>

      <ConfirmDialog
        open={isConfirmOpen}
        title="Удалить книгу?"
        description={`Книга «${book.title}» и все её рецепты будут удалены. Это действие нельзя отменить.`}
        isBusy={isDeleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setConfirmOpen(false)
          setDeleteError('')
        }}
      />
    </div>
  )
}
