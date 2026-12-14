import { Link } from 'react-router-dom'
import { useGetBooksQuery } from '../api/booksApi'
import BooksList from '../components/BooksList'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import Spinner from '../components/Spinner'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { usePageParam } from '../hooks/usePageParam'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { plural } from '../utils/format'

const PAGE_SIZE = 10

export default function BooksPage() {
  const [page, setPage] = usePageParam()
  const user = useCurrentUser()
  useDocumentTitle('Все книги')

  const { data, isLoading, isFetching, error, refetch } = useGetBooksQuery({
    page,
    size: PAGE_SIZE,
    sort: 'createdAt,desc',
  })

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Все книги</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {data
              ? `${data.total} ${plural(data.total, 'книга', 'книги', 'книг')} · доступные вам`
              : 'Книги, доступные вам'}
          </p>
        </div>
        {user ? (
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            <Link to="/" className="btn btn-secondary">
              Мои книги
            </Link>
            <Link to="/books/new" className="btn btn-primary">
              Создать книгу
            </Link>
          </div>
        ) : null}
      </div>

      <ErrorBanner error={error} onRetry={refetch} />

      {isLoading ? <Spinner /> : null}

      {!isLoading && !error && data?.items?.length ? (
        <BooksList
          books={data.items}
          page={data.page}
          totalPages={data.totalPages}
          onPageChange={setPage}
          isFetching={isFetching}
        />
      ) : null}

      {!isLoading && !error && !data?.items?.length ? (
        <div className="card">
          <EmptyState
            title="Книг пока нет"
            description="Публичные книги появятся здесь, как только их создадут пользователи."
          />
        </div>
      ) : null}
    </div>
  )
}
