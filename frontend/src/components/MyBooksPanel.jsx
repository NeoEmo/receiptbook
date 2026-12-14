import { Link } from 'react-router-dom'
import { useGetBooksQuery } from '../api/booksApi'
import BooksList from './BooksList'
import EmptyState from './EmptyState'
import ErrorBanner from './ErrorBanner'
import Spinner from './Spinner'
import TabNav from './TabNav'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { usePageParam } from '../hooks/usePageParam'
import { plural } from '../utils/format'

const PAGE_SIZE = 10

/**
 * Книги на личном столе: собственные (включая форки) или со-авторские.
 * Это два разных серверных фильтра, поэтому и списки разделены вкладками.
 * @param {{scope?: 'mine'|'collaborators'}} props
 */
export default function MyBooksPanel({ scope = 'mine' }) {
  const user = useCurrentUser()
  const [page, setPage] = usePageParam()
  const isCollaborators = scope === 'collaborators'

  const { data, isLoading, isFetching, error, refetch } = useGetBooksQuery(
    {
      page,
      size: PAGE_SIZE,
      sort: 'createdAt,desc',
      ...(isCollaborators ? { collaborator: true } : { authorId: user?.id }),
    },
    { skip: !user },
  )

  return (
    <div>
      <div className="mb-4">
        <TabNav
          label="Мои и со-авторские книги"
          activeKey={scope}
          items={[
            { key: 'mine', label: 'Мои', to: '/' },
            { key: 'collaborators', label: 'Со-авторские', to: '/?scope=collaborators' },
          ]}
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {data
            ? `${data.total} ${plural(data.total, 'книга', 'книги', 'книг')} · ${
                isCollaborators ? 'где вы со-автор' : 'включая форки'
              }`
            : isCollaborators
              ? 'Книги, где вы со-автор'
              : 'Ваши книги и форки'}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/catalog" className="btn btn-secondary">
            Все книги
          </Link>
          {isCollaborators ? null : (
            <Link to="/books/new" className="btn btn-primary">
              Создать книгу
            </Link>
          )}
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
          {isCollaborators ? (
            <EmptyState
              title="Со-авторских книг пока нет"
              description="Когда автор добавит вас со-автором, книга появится здесь — с теми правами, которые он выдаст."
              action={
                <Link to="/catalog" className="btn btn-secondary">
                  Смотреть каталог
                </Link>
              }
            />
          ) : (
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
          )}
        </div>
      ) : null}
    </div>
  )
}
