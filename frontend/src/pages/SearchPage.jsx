import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useGetBooksQuery } from '../api/booksApi'
import { useGetRecipesQuery } from '../api/recipesApi'
import BooksList from '../components/BooksList'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import Pagination from '../components/Pagination'
import RecipeList from '../components/RecipeList'
import { SearchIcon } from '../components/SearchBox'
import Spinner from '../components/Spinner'
import TabNav from '../components/TabNav'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePageParam } from '../hooks/usePageParam'
import { plural } from '../utils/format'

const PAGE_SIZE = 10

/**
 * Поиск по названию и описанию книг и рецептов (`q` на бэкенде).
 */
export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = usePageParam()
  const query = (searchParams.get('q') ?? '').trim()
  const activeTab = searchParams.get('tab') === 'recipes' ? 'recipes' : 'books'

  const [value, setValue] = useState(query)

  useEffect(() => {
    setValue(query)
  }, [query])

  useDocumentTitle(query ? `Поиск: ${query}` : 'Поиск')

  const booksQuery = useGetBooksQuery(
    { q: query, page, size: PAGE_SIZE, sort: 'createdAt,desc' },
    { skip: !query || activeTab !== 'books' },
  )
  const recipesQuery = useGetRecipesQuery(
    { q: query, page, size: PAGE_SIZE, sort: 'createdAt,desc' },
    { skip: !query || activeTab !== 'recipes' },
  )
  const active = activeTab === 'books' ? booksQuery : recipesQuery
  const total = active.data?.total ?? 0

  const handleSubmit = (event) => {
    event.preventDefault()
    const next = new URLSearchParams()

    if (value.trim()) {
      next.set('q', value.trim())
    }

    if (activeTab === 'recipes') {
      next.set('tab', 'recipes')
    }

    setSearchParams(next)
  }

  const tabBase = query ? `/search?q=${encodeURIComponent(query)}` : '/search'
  const booksTo = tabBase
  const recipesTo = `${tabBase}${tabBase.includes('?') ? '&' : '?'}tab=recipes`

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Поиск</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ищем по названию и описанию книг и рецептов.
        </p>
      </div>

      <form role="search" className="mb-4 flex flex-col gap-2 sm:flex-row" onSubmit={handleSubmit}>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            className="input pl-9"
            type="search"
            placeholder="Например, шарлотка или завтрак"
            aria-label="Поисковый запрос"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary shrink-0">
          Найти
        </button>
      </form>

      {!query ? (
        <div className="card">
          <EmptyState
            title="Введите запрос"
            description="Можно искать по нескольким словам — найдутся записи, где встречаются все слова."
          />
        </div>
      ) : (
        <>
          <div className="mb-4">
            <TabNav
              label="Что искать"
              activeKey={activeTab}
              items={[
                { key: 'books', label: 'Книги', to: booksTo },
                { key: 'recipes', label: 'Рецепты', to: recipesTo },
              ]}
            />
          </div>

          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
            {active.data
              ? `${total} ${plural(
                  total,
                  activeTab === 'books' ? 'книга' : 'рецепт',
                  activeTab === 'books' ? 'книги' : 'рецепта',
                  activeTab === 'books' ? 'книг' : 'рецептов',
                )} по запросу «${query}»`
              : `Ищем по запросу «${query}»…`}
          </p>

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
              />
            ) : (
              <div className="card">
                <RecipeList recipes={active.data.items} />
                <Pagination
                  page={active.data.page}
                  totalPages={active.data.totalPages}
                  onChange={setPage}
                  disabled={active.isFetching}
                />
              </div>
            )
          ) : null}

          {!active.isLoading && !active.error && active.data && !active.data.items?.length ? (
            <div className="card">
              <EmptyState
                title="Ничего не найдено"
                description={`По запросу «${query}» нет ${activeTab === 'books' ? 'книг' : 'рецептов'}. Попробуйте другие слова.`}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
