import { useMemo, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import {
  useGetCategoriesQuery,
  useSearchTagsQuery,
} from '../api/dictionariesApi'
import { useDecideProposalMutation, useGetProposalQuery } from '../api/proposalsApi'
import { useGetRecipeQuery } from '../api/recipesApi'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import ProposalComments from '../components/ProposalComments'
import ProposalDiff from '../components/ProposalDiff'
import ProposalStatusBadge from '../components/ProposalStatusBadge'
import Spinner from '../components/Spinner'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useIngredientLookup } from '../hooks/useIngredientLookup'
import { getApiErrorMessage } from '../utils/errors'
import { formatInstant } from '../utils/format'
import { canEdit } from '../utils/permissions'
import { buildProposalDiff, isPendingProposal } from '../utils/proposals'

function MetaRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-800 dark:text-slate-200">{value}</dd>
    </div>
  )
}

export default function ProposalPage() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const user = useCurrentUser()
  const [actionError, setActionError] = useState('')

  const proposalQuery = useGetProposalQuery(id)
  const proposal = proposalQuery.data

  const recipeQuery = useGetRecipeQuery(proposal?.recipeId, { skip: !proposal?.recipeId })
  const recipe = recipeQuery.data

  const categoriesQuery = useGetCategoriesQuery(undefined, { skip: !proposal })
  const tagsQuery = useSearchTagsQuery({ q: '', limit: 100 }, { skip: !proposal })

  const unknownIngredientIds = useMemo(() => {
    const payloadIngredients = proposal?.payload?.ingredients

    if (!Array.isArray(payloadIngredients)) {
      return []
    }

    const known = new Set((recipe?.ingredients ?? []).map((item) => item.ingredientId))

    return payloadIngredients
      .map((item) => item.ingredientId)
      .filter((id) => id !== null && id !== undefined && !known.has(id))
  }, [proposal?.payload, recipe])

  const fetchedIngredients = useIngredientLookup(unknownIngredientIds)

  const [decide, { isLoading: isDeciding }] = useDecideProposalMutation()

  useDocumentTitle(proposal ? `Предложение #${proposal.id}` : 'Предложение')

  const categories = categoriesQuery.data ?? []
  const tags = tagsQuery.data ?? []

  const diff = useMemo(() => {
    if (!proposal?.payload || !recipe) {
      return []
    }

    return buildResolverDiff(proposal.payload, recipe, categories, tags, fetchedIngredients)
  }, [proposal?.payload, recipe, categories, tags, fetchedIngredients])

  const runAction = async (action) => {
    setActionError('')

    try {
      await decide({ id, action }).unwrap()
      dispatch(
        pushToast(
          action === 'accept'
            ? 'Предложение принято'
            : action === 'reject'
              ? 'Предложение отклонено'
              : 'Предложение отозвано',
        ),
      )
    } catch (apiError) {
      setActionError(getApiErrorMessage(apiError))
    }
  }

  if (proposalQuery.isLoading) {
    return <Spinner />
  }

  if (proposalQuery.error) {
    const forbidden = proposalQuery.error.status === 403

    return (
      <div className="card">
        <EmptyState
          title={forbidden ? 'Нет доступа' : 'Предложение не найдено'}
          description={
            forbidden
              ? 'Это предложение видно только автору рецепта, со-авторам с правом редактирования и его создателю.'
              : 'Возможно, ссылка устарела или предложение удалили.'
          }
          action={
            <Link to="/" className="btn btn-secondary">
              Все книги
            </Link>
          }
        />
      </div>
    )
  }

  if (!proposal) {
    return null
  }

  const pending = isPendingProposal(proposal.status)
  const isAuthor = proposal.proposerId === user?.id
  const canDecide = pending && Boolean(recipe) && canEdit(recipe, user)
  const canWithdraw = pending && isAuthor

  return (
    <div className="mx-auto w-full max-w-3xl">
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/">Книги</Link>
        {recipe ? (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/books/${recipe.bookId}`}>{recipe.bookTitle || 'Книга'}</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
          </>
        ) : null}
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 dark:text-slate-300">Предложение #{proposal.id}</span>
      </nav>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Предложение к рецепту «{proposal.recipeTitle || recipe?.title || 'без названия'}»
        </h1>
        <ProposalStatusBadge status={proposal.status} />
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <dl className="space-y-2 text-sm">
            <MetaRow label="Автор" value={proposal.proposerName || '—'} />
            <MetaRow label="Создано" value={formatInstant(proposal.createdAt)} />
            <MetaRow label="Версия рецепта" value={proposal.baseVersion ?? '—'} />
            {proposal.decidedAt ? (
              <MetaRow
                label="Решение"
                value={`${proposal.decidedByName || '—'}, ${formatInstant(proposal.decidedAt)}`}
              />
            ) : null}
          </dl>

          {proposal.comment ? (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Комментарий автора предложения
              </p>
              <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700 dark:text-slate-200">
                {proposal.comment}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {pending ? (
        <div className="card mb-4">
          <div className="card-body space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Что предлагается изменить
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Сравнение с текущей версией рецепта. Если рецепт уже изменился, при принятии
                возможен конфликт версий.
              </p>
            </div>

            {recipeQuery.isLoading ? <Spinner /> : null}
            {recipe && !recipeQuery.isLoading ? <ProposalDiff diff={diff} /> : null}
            {!recipe && !recipeQuery.isLoading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Не удалось загрузить рецепт для сравнения.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <ErrorBanner error={actionError ? { message: actionError } : null} />

      {canDecide || canWithdraw ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {canDecide ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isDeciding}
                onClick={() => runAction('accept')}
              >
                {isDeciding ? 'Сохраняем…' : 'Принять'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isDeciding}
                onClick={() => runAction('reject')}
              >
                Отклонить
              </button>
            </>
          ) : null}

          {canWithdraw ? (
            <button
              type="button"
              className="btn btn-secondary text-red-700 dark:text-red-300"
              disabled={isDeciding}
              onClick={() => runAction('withdraw')}
            >
              Отозвать
            </button>
          ) : null}
        </div>
      ) : null}

      {!pending ? (
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          Предложение рассмотрено
          {recipe ? (
            <>
              {' — '}
              рецепт можно посмотреть <Link to={`/recipes/${recipe.id}`}>на странице рецепта</Link>
            </>
          ) : null}
          .
        </p>
      ) : null}

      <ProposalComments proposalId={proposal.id} />
    </div>
  )
}

function buildResolverDiff(payload, recipe, categories, tags, fetchedIngredients) {
  return buildProposalDiff(payload, recipe, {
    categoryName: (categoryId) =>
      categories.find((category) => category.id === categoryId)?.name ??
      `Категория #${categoryId}`,
    tagName: (tagId) =>
      tags.find((tag) => tag.id === tagId)?.title ??
      recipe.tags?.find((tag) => tag.id === tagId)?.title ??
      `Тег #${tagId}`,
    ingredientName: (ingredientId) =>
      recipe.ingredients?.find((item) => item.ingredientId === ingredientId)?.ingredientName ??
      fetchedIngredients[String(ingredientId)] ??
      `Ингредиент #${ingredientId}`,
  })
}
