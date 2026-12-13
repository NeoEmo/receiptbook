import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useGetRecipeProposalsQuery } from '../api/proposalsApi'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { formatInstant } from '../utils/format'
import { canEdit } from '../utils/permissions'
import EmptyState from './EmptyState'
import ErrorBanner from './ErrorBanner'
import Pagination from './Pagination'
import ProposalStatusBadge from './ProposalStatusBadge'
import Spinner from './Spinner'

const PAGE_SIZE = 5

/**
 * Предложения изменений на странице рецепта.
 *
 * Гостю API отвечает 403, поэтому блок показывается только авторизованным.
 * Сервер сам решает, какие предложения видны: свои или все.
 * @param {{recipe: object}} props
 */
export default function ProposalsSection({ recipe }) {
  const user = useCurrentUser()
  const [page, setPage] = useState(1)

  const { data, isLoading, isFetching, error, refetch } = useGetRecipeProposalsQuery(
    { recipeId: recipe?.id, page, size: PAGE_SIZE },
    { skip: !user || !recipe?.id },
  )

  if (!user || !recipe) {
    return null
  }

  const canPropose = !canEdit(recipe, user)

  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Предложения</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {canPropose
              ? 'Если видите, что улучшить, предложите изменения — автор решит, принимать их или нет.'
              : 'Вы можете менять рецепт напрямую, а здесь видны предложения других пользователей.'}
          </p>
        </div>

        {canPropose ? (
          <Link to={`/recipes/${recipe.id}/propose`} className="btn btn-secondary">
            Предложить изменения
          </Link>
        ) : null}
      </div>

      <ErrorBanner error={error} onRetry={refetch} />

      {isLoading ? <Spinner /> : null}

      {!isLoading && !error && data?.items?.length ? (
        <div className="card">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.items.map((proposal) => (
              <li key={proposal.id}>
                <Link
                  to={`/proposals/${proposal.id}`}
                  className="block px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-sky-700 dark:text-sky-400">
                      Предложение #{proposal.id}
                    </span>
                    <ProposalStatusBadge status={proposal.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {proposal.proposerName || 'Пользователь'} · {formatInstant(proposal.createdAt)}
                  </p>
                  {proposal.comment ? (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {proposal.comment}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onChange={setPage}
            disabled={isFetching}
          />
        </div>
      ) : null}

      {!isLoading && !error && !data?.items?.length ? (
        <div className="card">
          <EmptyState
            title="Предложений пока нет"
            description="Здесь появятся предложения изменить этот рецепт."
          />
        </div>
      ) : null}
    </section>
  )
}
