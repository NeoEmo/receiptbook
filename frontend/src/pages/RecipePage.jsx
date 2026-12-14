import { Fragment, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDeleteRecipeMutation, useGetRecipeQuery, useUpdateRecipeMutation } from '../api/recipesApi'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import FavoriteButton from '../components/FavoriteButton'
import FontMenu from '../components/FontMenu'
import IconImage from '../components/IconImage'
import ProposalsSection from '../components/ProposalsSection'
import ReviewsSection from '../components/ReviewsSection'
import Spinner from '../components/Spinner'
import StarRating from '../components/StarRating'
import TagList from '../components/TagList'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFontSettings } from '../hooks/useFontSettings'
import { getApiErrorMessage } from '../utils/errors'
import { contentTypographyStyle, fontFromApi, fontToApi } from '../utils/appearance'
import { formatDateTime, formatMinutes } from '../utils/format'
import { cuisineLabels, difficultyLabels, labelOf } from '../utils/labels'
import { canDelete, canEdit } from '../utils/permissions'
import { ingredientAmount } from '../utils/recipe'

function MetaItem({ label, value }) {
  return (
    <div className="rounded-md bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800 dark:text-slate-100">{value}</dd>
    </div>
  )
}

export default function RecipePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useCurrentUser()
  const fonts = useFontSettings()
  const fontOverride = fonts.settings.recipe?.[id] ?? 'inherit'
  const [isConfirmOpen, setConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleteRecipe, { isLoading: isDeleting }] = useDeleteRecipeMutation()
  const [updateRecipe] = useUpdateRecipeMutation()
  const { data: recipe, isLoading, error, refetch } = useGetRecipeQuery(id)

  useDocumentTitle(recipe?.title)

  const handleDelete = async () => {
    setDeleteError('')

    try {
      await deleteRecipe(id).unwrap()
      dispatch(pushToast('Рецепт удалён'))
      navigate(`/books/${recipe.bookId}`, { replace: true })
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError))
    }
  }

  if (isLoading) {
    return <Spinner />
  }

  if (error) {
    if (error.status === 404) {
      return (
        <div className="card">
          <EmptyState
            title="Рецепт не найден"
            description="Возможно, ссылка устарела, рецепт удалили или у вас нет к нему доступа."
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
        <ErrorBanner error={error} onRetry={refetch} />
        <Link to="/" className="btn btn-secondary">
          Все книги
        </Link>
      </div>
    )
  }

  if (!recipe) {
    return null
  }

  const serverFont = fontFromApi(recipe.fontFamily)
  const recipeFont = fonts.fontFor('recipe', id, serverFont)
  const canChangeFont = canEdit(recipe, user)
  // у автора показываем серверный шрифт (его видят все), у читателя — личное переопределение
  const fontMenuValue = canChangeFont ? serverFont : fontOverride

  const handleFontChange = async (value) => {
    if (!canChangeFont) {
      fonts.setEntityFont('recipe', id, value)
      return
    }

    try {
      await updateRecipe({ id, fontFamily: fontToApi(value) }).unwrap()
      fonts.setEntityFont('recipe', id, 'inherit')
      dispatch(pushToast('Шрифт рецепта сохранён'))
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
        <Link to={`/books/${recipe.bookId}`}>{recipe.bookTitle || `Книга #${recipe.bookId}`}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 dark:text-slate-200">{recipe.title}</span>
      </nav>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <IconImage kind="recipe" id={recipe.id} iconUrl={recipe.iconUrl} className="h-16 w-16" />
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{recipe.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
              <StarRating value={recipe.rating} count={recipe.reviewCount} />
              <span className="flex flex-wrap items-center gap-2">
                <span>Теги:</span>
                <TagList tags={recipe.tags} tab="recipes" />
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 self-start">
          <FontMenu
            value={fontMenuValue}
            label="Шрифт рецепта"
            includeInherit={!canChangeFont}
            catalog={!canChangeFont}
            hint={canChangeFont ? 'Сохраняется для всех читателей' : 'Сохраняется в этом браузере'}
            onChange={handleFontChange}
          />
          <FavoriteButton kind="recipe" id={recipe.id} favorite={Boolean(recipe.favorite)} />
          {canEdit(recipe, user) ? (
            <Link to={`/recipes/${recipe.id}/edit`} className="btn btn-secondary">
              Редактировать
            </Link>
          ) : null}
          {canDelete(recipe, user) ? (
            <button
              type="button"
              className="btn bg-red-700 text-white hover:bg-red-800"
              onClick={() => setConfirmOpen(true)}
            >
              Удалить
            </button>
          ) : null}
          <Link to={`/books/${recipe.bookId}`} className="btn btn-secondary">
            К книге
          </Link>
        </div>
      </div>

      <div
        style={contentTypographyStyle(
          recipeFont,
          fonts.settings.size,
          fonts.settings.lineHeight,
        )}
      >
        <div className="card mb-6">
        <div className="card-body">
          <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">
            {recipe.description || 'Описание не указано.'}
          </p>

          <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <MetaItem label="Категория" value={recipe.category?.name || 'Не указано'} />
            <MetaItem label="Сложность" value={labelOf(difficultyLabels, recipe.difficulty)} />
            <MetaItem label="Кухня" value={labelOf(cuisineLabels, recipe.cuisine)} />
            <MetaItem label="Время" value={formatMinutes(recipe.time)} />
            <MetaItem label="Порции" value={recipe.portions ?? '—'} />
            <MetaItem label="Калории" value={recipe.calories ?? '—'} />
            <MetaItem label="Автор" value={recipe.authorName || '—'} />
            <MetaItem label="Создан" value={formatDateTime(recipe.createdAt)} />
            {recipe.createdByName ? (
              <MetaItem label="Создал(а)" value={recipe.createdByName} />
            ) : null}
            {recipe.updatedByName ? (
              <MetaItem label="Изменил(а)" value={recipe.updatedByName} />
            ) : null}
          </dl>
        </div>
      </div>

      <section className="mb-6">
        <h2 className="mb-3 text-xl font-semibold text-slate-900 dark:text-slate-100">Ингредиенты</h2>
        {recipe.ingredients?.length ? (
          <div className="card w-fit min-w-[14rem] max-w-full">
            <dl className="grid grid-cols-[auto_auto] gap-x-8 gap-y-1.5 px-4 py-3">
              {recipe.ingredients.map((ingredient) => (
                <Fragment key={ingredient.id ?? `${ingredient.ingredientId}-${ingredient.amount}`}>
                  <dt className="break-words text-slate-700 dark:text-slate-200">
                    {ingredient.ingredientName || '—'}
                  </dt>
                  <dd className="whitespace-nowrap text-sm tabular-nums text-slate-500 dark:text-slate-400">
                    {ingredientAmount(ingredient)}
                  </dd>
                </Fragment>
              ))}
            </dl>
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">Ингредиенты не указаны.</p>
        )}
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-xl font-semibold text-slate-900 dark:text-slate-100">Приготовление</h2>
        {recipe.steps?.length ? (
          <ol className="space-y-3">
            {recipe.steps.map((step) => (
              <li key={step.id} className="card">
                <div className="card-body flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
                    {step.stepNumber}
                  </span>
                  <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">Шаги не указаны.</p>
        )}
      </section>

      {recipe.sources ? (
        <section>
          <h2 className="mb-3 text-xl font-semibold text-slate-900 dark:text-slate-100">Источники</h2>
          <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">{recipe.sources}</p>
        </section>
      ) : null}

      <ProposalsSection recipe={recipe} />

      <ReviewsSection
        key={`recipe-${recipe.id}`}
        kind="recipe"
        targetId={recipe.id}
        authorId={recipe.authorId}
        reviewCount={recipe.reviewCount}
      />
      </div>

      <ConfirmDialog
        open={isConfirmOpen}
        title="Удалить рецепт?"
        description={`Рецепт «${recipe.title}» будет удалён без возможности восстановления.`}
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
