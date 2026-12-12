import { useSearchParams } from 'react-router-dom'
import { useGetBooksQuery } from '../api/booksApi'
import { useGetRecipesQuery } from '../api/recipesApi'
import BooksList from '../components/BooksList'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import Pagination from '../components/Pagination'
import RecipeList from '../components/RecipeList'
import Spinner from '../components/Spinner'
import TabNav from '../components/TabNav'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePageParam } from '../hooks/usePageParam'
import { plural } from '../utils/format'

const PAGE_SIZE = 10

export default function FavoritesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = usePageParam()
  const activeTab = searchParams.get('tab') === 'recipes' ? 'recipes' : 'books'

  useDocumentTitle('Избранное')

  const booksQuery = useGetBooksQuery(
    { favorite: true, page, size: PAGE_SIZE, sort: 'createdAt,desc' },
    { skip: activeTab !== 'books' },
  )
  const recipesQuery = useGetRecipesQuery(
    { favorite: true, page, size: PAGE_SIZE, sort: 'createdAt,desc' },
    { skip: activeTab !== 'recipes' },
  )

  const switchTab = (tab) => {
    const next = new URLSearchParams(searchParams)
    next.delete('page')

    if (tab === 'books') {
      next.delete('tab')
    } else {
      next.set('tab', tab)
    }

    setSearchParams(next)
  }

  const books = activeTab === 'books' ? booksQuery : null
  const recipes = activeTab === 'recipes' ? recipesQuery : null
  const active = books ?? recipes
  const total = active.data?.total

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Избранное</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {total != null
            ? `${total} ${plural(total, activeTab === 'books' ? 'книга' : 'рецепт', activeTab === 'books' ? 'книги' : 'рецепта', activeTab === 'books' ? 'книг' : 'рецептов')}`
            : 'Книги и рецепты, которые вы отметили сердечком.'}
        </p>
      </div>

      <div className="mb-4">
        <TabNav
          label="Что показать"
          activeKey={activeTab}
          items={[
            { key: 'books', label: 'Книги', to: '/favorites' },
            { key: 'recipes', label: 'Рецепты', to: '/favorites?tab=recipes' },
          ]}
        />
      </div>

      <ErrorBanner error={active.error} onRetry={active.refetch} />

      {active.isLoading ? <Spinner /> : null}

      {!active.isLoading && !active.error && active.data?.items?.length ? (
        activeTab === 'books' ? (
          <BooksList
            books={active.data.items}
            page={active.data.page}
            totalPages={active.data.totalPages}
            onPageChange={setPage}
            isFetching={active.isFetching}
            favoriteActions
          />
        ) : (
          <div className="card">
            <RecipeList recipes={active.data.items} favoriteActions />
            <Pagination
              page={active.data.page}
              totalPages={active.data.totalPages}
              onChange={setPage}
              disabled={active.isFetching}
            />
          </div>
        )
      ) : null}

      {!active.isLoading && !active.error && !active.data?.items?.length ? (
        <div className="card">
          <EmptyState
            title={activeTab === 'books' ? 'Избранных книг нет' : 'Избранных рецептов нет'}
            description="Нажмите сердечко на странице книги или рецепта — они появятся здесь."
          />
        </div>
      ) : null}
    </div>
  )
}
