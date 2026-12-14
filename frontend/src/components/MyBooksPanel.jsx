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

const SCOPE_META = {
  mine: {
    title: 'Мои книги',
    fallback: 'Ваши книги и форки',
    suffix: 'включая форки',
  },
  collaborators: {
    title: 'Со-авторские книги',
    fallback: 'Книги, где вы со-автор',
    suffix: 'где вы со-автор',
  },
}

/**
 * Один список личного стола: свои книги/форки или со-авторские.
 * @param {{scope: 'mine'|'collaborators', showHeading?: boolean, compactEmpty?: boolean}} props
 */
function BooksScopeSection({ scope, showHeading = false, compactEmpty = false }) {
  const user = useCurrentUser()
  const isCollaborators = scope === 'collaborators'
  const meta = SCOPE_META[scope]
  const [page, setPage] = usePageParam(isCollaborators ? 'collabPage' : 'page')

  const { data, isLoading, isFetching, error, refetch } = useGetBooksQuery(
    {
      page,
      size: PAGE_SIZE,
      sort: 'createdAt,desc',
      ...(isCollaborators ? { collaborator: true } : { authorId: user?.id }),
    },
    { skip: !user },
  )

  const isEmpty = !isLoading && !error && !data?.items?.length

  return (
    <section>
      {showHeading ? (
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
          {meta.title}
        </h2>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {data
            ? `${data.total} ${plural(data.total, 'книга', 'книги', 'книг')} · ${meta.suffix}`
            : meta.fallback}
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

      {isEmpty && compactEmpty ? (
        <div className="card">
          <div className="card-body text-sm text-slate-600 dark:text-slate-300">
            {isCollaborators ? (
              'Книг, где вы со-автор, пока нет.'
            ) : (
              <>
                Своих книг пока нет.{' '}
                <Link to="/books/new" className="font-medium text-sky-800 dark:text-sky-300">
                  Создать книгу
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}

      {isEmpty && !compactEmpty ? (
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
    </section>
  )
}

/**
 * Книги на личном столе. Набор списков задаётся в HomePage шестерёнкой:
 * «Мои», «Со-авторские» или оба.
 * @param {{scopes?: Array<'mine'|'collaborators'>}} props
 */
export default function MyBooksPanel({ scopes = ['mine', 'collaborators'] }) {
  const multiple = scopes.length > 1

  return (
    <div className={multiple ? 'space-y-8' : undefined}>
      {scopes.map((scope) => (
        <BooksScopeSection
          key={scope}
          scope={scope}
          showHeading={multiple && scope === 'collaborators'}
          compactEmpty={multiple}
        />
      ))}
    </div>
  )
}
