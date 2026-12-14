import { Link } from 'react-router-dom'
import { useGetBooksQuery } from '../api/booksApi'
import BooksList from './BooksList'
import EmptyState from './EmptyState'
import ErrorBanner from './ErrorBanner'
import Spinner from './Spinner'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { usePageParam } from '../hooks/usePageParam'
import { plural } from '../utils/format'

const PAGE_SIZE = 10

/**
 * Личные книги пользователя: собственные и форки (форки тоже принадлежат автору).
 */
export default function MyBooksPanel() {
  const user = useCurrentUser()
  const [page, setPage] = usePageParam()

  const { data, isLoading, isFetching, error, refetch } = useGetBooksQuery(
    {
      page,
      size: PAGE_SIZE,
      sort: 'createdAt,desc',
      authorId: user?.id,
    },
    { skip: !user },
  )

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {data
            ? `${data.total} ${plural(data.total, 'книга', 'книги', 'книг')} · включая форки`
            : 'Ваши книги и форки'}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/catalog" className="btn btn-secondary">
            Все книги
          </Link>
          <Link to="/books/new" className="btn btn-primary">
            Создать книгу
          </Link>
        </div>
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
            title="У вас пока нет книг"
            description="Создайте свою книгу рецептов или найдите чужую публичную книгу и форкните её."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/books/new" className="btn btn-primary">
                  Создать книгу
                </Link>
                <Link to="/catalog" className="btn btn-secondary">
                  Все книги
                </Link>
              </div>
            }
          />
        </div>
      ) : null}
    </div>
  )
}
