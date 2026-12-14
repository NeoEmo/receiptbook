import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  useCreateRecipeMutation,
  useGetRecipeQuery,
  useUpdateRecipeMutation,
} from '../api/recipesApi'
import { useCreateProposalMutation } from '../api/proposalsApi'
import { useGetBookQuery, useGetBooksQuery } from '../api/booksApi'
import { useGetCategoriesQuery } from '../api/dictionariesApi'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import FontPicker from '../components/FontPicker'
import FormField from '../components/FormField'
import IconUploader from '../components/IconUploader'
import IngredientPicker from '../components/IngredientPicker'
import SelectInput from '../components/SelectInput'
import Spinner from '../components/Spinner'
import TagPicker from '../components/TagPicker'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getApiErrorMessage, getFieldErrors } from '../utils/errors'
import { cuisineLabels, difficultyLabels, unitLabels, visibilityLabels } from '../utils/labels'
import { buildPatch } from '../utils/patch'
import { canEdit } from '../utils/permissions'
import {
  emptyIngredientRow,
  emptyRecipeForm,
  emptyStepRow,
  hasRecipeErrors,
  mapRecipeFieldErrors,
  moveItem,
  recipeFormToPayload,
  recipeToForm,
  validateRecipeForm,
} from '../utils/recipeForm'

function enumOptions(labels, { skipUnknown = true } = {}) {
  return Object.entries(labels).filter(([value]) => !(skipUnknown && value === 'UNKNOWN'))
}

const EMPTY_ERRORS = { fields: {}, ingredients: {}, steps: {} }

function fieldClass(hasError) {
  return `input ${hasError ? 'input-invalid' : ''}`
}

export default function RecipeFormPage({ propose = false }) {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const isPropose = propose && Boolean(id)
  const isEdit = Boolean(id) && !isPropose
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useCurrentUser()

  const urlBookId = searchParams.get('bookId') ?? ''
  const recipeQuery = useGetRecipeQuery(id, { skip: !isEdit && !isPropose })
  const recipe = recipeQuery.data

  const [form, setForm] = useState(() => emptyRecipeForm(urlBookId))
  const [initial, setInitial] = useState(null)
  const [bookId, setBookId] = useState(urlBookId)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState(EMPTY_ERRORS)
  const [comment, setComment] = useState('')

  const { data: categories = [] } = useGetCategoriesQuery()

  // список книг для выбора: админ видит все, остальные — свои
  const booksQuery = useGetBooksQuery(
    {
      size: 100,
      sort: 'title,asc',
      ...(user?.role === 'ADMIN' ? {} : { authorId: user?.id }),
    },
    { skip: isEdit || isPropose || Boolean(urlBookId) || !user },
  )
  const books = booksQuery.data?.items ?? []

  const fixedBookQuery = useGetBookQuery(urlBookId || recipe?.bookId, {
    skip: !(urlBookId || recipe?.bookId),
  })
  const fixedBook = fixedBookQuery.data

  const [createRecipe, { isLoading: isCreating }] = useCreateRecipeMutation()
  const [updateRecipe, { isLoading: isUpdating }] = useUpdateRecipeMutation()
  const [createProposal, { isLoading: isProposing }] = useCreateProposalMutation()
  const isSaving = isCreating || isUpdating || isProposing

  // заполняем форму, когда рецепт загрузился
  if ((isEdit || isPropose) && recipe && !initial) {
    const next = recipeToForm(recipe)
    setForm(next)
    setInitial(recipeFormToPayload(next))
    setBookId(String(recipe.bookId ?? ''))
  }

  const heading = isPropose ? 'Предложить изменения' : isEdit ? 'Редактировать рецепт' : 'Новый рецепт'
  const backTo =
    (isEdit || isPropose) && recipe ? `/recipes/${id}` : bookId ? `/books/${bookId}` : '/'

  useDocumentTitle(heading)

  const change = (field) => (event) => {
    setForm((previous) => ({ ...previous, [field]: event.target.value }))
    clearFieldError(field)
  }

  const clearFieldError = (field) => {
    setErrors((previous) => {
      if (!previous.fields[field]) {
        return previous
      }

      const fields = { ...previous.fields }
      delete fields[field]

      return { ...previous, fields }
    })
  }

  const clearIngredientError = (key) => {
    setErrors((previous) => {
      if (!previous.ingredients[key]) {
        return previous
      }

      const ingredients = { ...previous.ingredients }
      delete ingredients[key]

      return { ...previous, ingredients }
    })
  }

  const clearStepError = (key) => {
    setErrors((previous) => {
      if (!previous.steps[key]) {
        return previous
      }

      const steps = { ...previous.steps }
      delete steps[key]

      return { ...previous, steps }
    })
  }

  const updateRow = (listName, key, patch) => {
    setForm((previous) => ({
      ...previous,
      [listName]: previous[listName].map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }))

    if (listName === 'ingredients') {
      clearIngredientError(key)
    } else if (listName === 'steps') {
      clearStepError(key)
    }
  }

  const removeRow = (listName, key) => {
    setForm((previous) => ({
      ...previous,
      [listName]: previous[listName].filter((row) => row.key !== key),
    }))

    if (listName === 'ingredients') {
      clearIngredientError(key)
    } else if (listName === 'steps') {
      clearStepError(key)
    }
  }

  const addRow = (listName, row) => {
    setForm((previous) => ({ ...previous, [listName]: [...previous[listName], row] }))
  }

  /**
   * Сохраняет PATCH. Ингредиенты бэкенд теперь обновляет на месте,
   * поэтому достаточно одного запроса (двухшаговый обход больше не нужен).
   */
  const savePatch = async (patch) => updateRecipe({ id, ...patch }).unwrap()

  /**
   * Переносит серверные ошибки полей (`fieldErrors`) в состояние формы.
   * @param {object} apiError ответ API
   * @returns {boolean} удалось ли разложить ошибки по полям
   */
  const applyServerFieldErrors = (apiError) => {
    const fieldErrors = getFieldErrors(apiError)

    if (!fieldErrors) {
      return false
    }

    // ошибки предложения приходят путями вида `payload.title`
    const normalized = Object.fromEntries(
      Object.entries(fieldErrors).map(([path, message]) => [path.replace(/^payload\./, ''), message]),
    )

    setErrors(mapRecipeFieldErrors(normalized, form))
    focusFirstInvalid()
    return true
  }

  const focusFirstInvalid = () => {
    setTimeout(() => {
      const element = document.querySelector('[aria-invalid="true"]')

      if (element) {
        element.focus({ preventScroll: true })
        element.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }, 0)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const validation = validateRecipeForm(form)

    if (!isEdit && !isPropose && !bookId) {
      validation.fields.book = 'Выберите книгу, в которой будет рецепт'
    }

    if (hasRecipeErrors(validation)) {
      setErrors(validation)
      focusFirstInvalid()
      return
    }

    setErrors(EMPTY_ERRORS)

    try {
      if (isPropose) {
        if (!comment.trim()) {
          setError('Опишите, что и зачем хотите изменить')
          return
        }

        const patch = buildPatch(initial ?? {}, recipeFormToPayload(form))

        // шрифт — оформление, а не содержание рецепта: в предложение не попадает
        delete patch.fontFamily

        if (!Object.keys(patch).length) {
          setError('Измените хотя бы одно поле рецепта — иначе предложение пустое')
          return
        }

        const created = await createProposal({
          recipeId: id,
          comment: comment.trim(),
          payload: patch,
        }).unwrap()
        dispatch(pushToast('Предложение отправлено'))
        navigate(`/proposals/${created.id}`)
        return
      }

      if (isEdit) {
        const payload = recipeFormToPayload(form)
        const patch = buildPatch(initial ?? {}, payload)

        if (!Object.keys(patch).length) {
          navigate(`/recipes/${id}`)
          return
        }

        const updated = await savePatch(patch)
        dispatch(pushToast('Изменения сохранены'))
        navigate(`/recipes/${updated.id}`)
        return
      }

      const created = await createRecipe(recipeFormToPayload(form, bookId)).unwrap()
      dispatch(pushToast('Рецепт создан'))
      navigate(`/recipes/${created.id}`)
    } catch (apiError) {
      if (!applyServerFieldErrors(apiError)) {
        setError(getApiErrorMessage(apiError))
      }
    }
  }

  if ((isEdit || isPropose) && recipeQuery.isLoading) {
    return <Spinner />
  }

  if ((isEdit || isPropose) && recipeQuery.error) {
    if (recipeQuery.error.status === 404) {
      return (
        <div className="card">
          <EmptyState
            title="Рецепт не найден"
            description="Возможно, ссылка устарела или рецепт удалили."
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
        <ErrorBanner error={recipeQuery.error} onRetry={recipeQuery.refetch} />
        <Link to="/" className="btn btn-secondary">
          Все книги
        </Link>
      </div>
    )
  }

  if (isPropose && recipe && canEdit(recipe, user)) {
    return (
      <div className="card">
        <EmptyState
          title="Рецепт можно менять напрямую"
          description="Вы автор, администратор или со-автор с правом редактирования — предложение не нужно."
          action={
            <Link to={`/recipes/${id}/edit`} className="btn btn-secondary">
              Редактировать рецепт
            </Link>
          }
        />
      </div>
    )
  }

  if (isPropose && recipe && fixedBook && fixedBook.visibility !== 'PUBLIC') {
    return (
      <div className="card">
        <EmptyState
          title="Предложения принимаются только для публичных книг"
          description="Эта книга приватная, поэтому предложить изменения нельзя."
          action={
            <Link to={`/recipes/${id}`} className="btn btn-secondary">
              К рецепту
            </Link>
          }
        />
      </div>
    )
  }

  if (isEdit && recipe && !canEdit(recipe, user)) {
    return (
      <div className="card">
        <EmptyState
          title="Недостаточно прав"
          description="Редактировать рецепт может только его автор или администратор."
          action={
            <Link to={`/recipes/${id}`} className="btn btn-secondary">
              К рецепту
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/">Книги</Link>
        {bookId ? (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/books/${bookId}`}>{fixedBook?.title ?? `Книга #${bookId}`}</Link>
          </>
        ) : null}
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 dark:text-slate-300">{heading}</span>
      </nav>

      {!isEdit && !isPropose ? (
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          Есть скриншоты рецепта?{' '}
          <Link to="/recipe-drafts">Соберите черновик</Link> — он хранится 31 день.
        </p>
      ) : null}

      <form className="space-y-6" onSubmit={handleSubmit} noValidate>
        <section className="card">
          <div className="card-body space-y-4">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{heading}</h1>

            <FormField
              label="Название"
              htmlFor="recipe-title"
              required
              error={errors.fields.title}
            >
              <input
                id="recipe-title"
                className={fieldClass(errors.fields.title)}
                type="text"
                aria-invalid={Boolean(errors.fields.title) || undefined}
                aria-required="true"
                required
                value={form.title}
                onChange={change('title')}
              />
            </FormField>

            <FormField label="Описание" htmlFor="recipe-description">
              <textarea
                id="recipe-description"
                className="input"
                rows={3}
                value={form.description}
                onChange={change('description')}
              />
            </FormField>

            {isEdit ? (
              <FormField label="Иконка" htmlFor="recipe-icon">
                <IconUploader kind="recipe" id={id} iconUrl={recipe?.iconUrl} />
              </FormField>
            ) : null}

            {isEdit || isPropose ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Книга: {fixedBook?.title ?? `#${bookId}`} (перенести рецепт в другую книгу нельзя)
              </p>
            ) : urlBookId ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Книга: {fixedBook?.title ?? `#${urlBookId}`}
              </p>
            ) : (
              <FormField
                label="Книга"
                htmlFor="recipe-book"
                required
                hint="Рецепт создаётся в вашей книге"
                error={errors.fields.book}
              >
                <SelectInput
                  id="recipe-book"
                  value={bookId}
                  invalid={Boolean(errors.fields.book)}
                  onChange={(event) => {
                    setBookId(event.target.value)
                    clearFieldError('book')
                  }}
                >
                  <option value="">Выберите книгу</option>
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                      {book.visibility === 'PRIVATE'
                        ? ` (${visibilityLabels[book.visibility].toLowerCase()})`
                        : ''}
                    </option>
                  ))}
                </SelectInput>
              </FormField>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-body grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Время, мин"
              htmlFor="recipe-time"
              required
              error={errors.fields.time}
            >
              <input
                id="recipe-time"
                className={fieldClass(errors.fields.time)}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={Boolean(errors.fields.time) || undefined}
                aria-required="true"
                required
                value={form.time}
                onChange={change('time')}
              />
            </FormField>

            <FormField label="Порции" htmlFor="recipe-portions" error={errors.fields.portions}>
              <input
                id="recipe-portions"
                className={fieldClass(errors.fields.portions)}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={Boolean(errors.fields.portions) || undefined}
                value={form.portions}
                onChange={change('portions')}
              />
            </FormField>

            <FormField label="Калории" htmlFor="recipe-calories" error={errors.fields.calories}>
              <input
                id="recipe-calories"
                className={fieldClass(errors.fields.calories)}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={Boolean(errors.fields.calories) || undefined}
                value={form.calories}
                onChange={change('calories')}
              />
            </FormField>

            <FormField label="Категория" htmlFor="recipe-category">
              <SelectInput
                id="recipe-category"
                value={form.categoryId}
                onChange={change('categoryId')}
              >
                <option value="">Не указано</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField label="Сложность" htmlFor="recipe-difficulty">
              <SelectInput
                id="recipe-difficulty"
                value={form.difficulty}
                onChange={change('difficulty')}
              >
                <option value="">Не указано</option>
                {enumOptions(difficultyLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField label="Кухня" htmlFor="recipe-cuisine">
              <SelectInput id="recipe-cuisine" value={form.cuisine} onChange={change('cuisine')}>
                <option value="">Не указано</option>
                {enumOptions(cuisineLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
        </section>

        {isPropose ? null : (
          <section className="card">
            <div className="card-body space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Шрифт</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Шрифт текста рецепта видят все читатели; на странице рецепта они могут
                  переопределить его для себя.
                </p>
              </div>
              <FontPicker
                label="Шрифт рецепта"
                value={form.fontFamily}
                onChange={(value) => setForm((previous) => ({ ...previous, fontFamily: value }))}
              />
            </div>
          </section>
        )}

        <section className="card">
          <div className="card-body space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Теги</h2>
            <TagPicker
              value={form.tags}
              onChange={(tags) => setForm((previous) => ({ ...previous, tags }))}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-body space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Шаги</h2>

            {form.steps.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Шагов пока нет.</p>
            ) : null}

            {form.steps.map((step, index) => {
              const stepError = errors.steps?.[step.key]

              return (
                <div key={step.key} className="space-y-1">
                  <div className="flex items-start gap-2">
                    <span className="mt-2 w-6 shrink-0 text-sm text-slate-500 dark:text-slate-400">
                      {index + 1}.
                    </span>
                    <textarea
                      className={`input ${stepError ? 'input-invalid' : ''}`}
                      rows={2}
                      aria-label={`Шаг ${index + 1}`}
                      aria-invalid={Boolean(stepError) || undefined}
                      value={step.description}
                      onChange={(event) =>
                        updateRow('steps', step.key, { description: event.target.value })
                      }
                    />
                    <div className="mt-1 flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        className="btn btn-secondary px-2 py-1"
                        aria-label="Поднять шаг"
                        disabled={index === 0}
                        onClick={() =>
                          setForm((previous) => ({
                            ...previous,
                            steps: moveItem(previous.steps, index, -1),
                          }))
                        }
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary px-2 py-1"
                        aria-label="Опустить шаг"
                        disabled={index === form.steps.length - 1}
                        onClick={() =>
                          setForm((previous) => ({
                            ...previous,
                            steps: moveItem(previous.steps, index, 1),
                          }))
                        }
                      >
                        ↓
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary mt-1 shrink-0 px-2 py-1"
                      aria-label="Удалить шаг"
                      onClick={() => removeRow('steps', step.key)}
                    >
                      ×
                    </button>
                  </div>

                  {stepError ? (
                    <p role="alert" className="pl-8 text-xs text-red-600 dark:text-red-400">
                      {stepError}
                    </p>
                  ) : null}
                </div>
              )
            })}

            <button type="button" className="btn btn-secondary" onClick={() => addRow('steps', emptyStepRow())}>
              Добавить шаг
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-body space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Ингредиенты</h2>

            {form.ingredients.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Ингредиентов пока нет.</p>
            ) : null}

            {form.ingredients.map((ingredient) => {
              const rowError = errors.ingredients?.[ingredient.key]

              return (
                <div key={ingredient.key} className="space-y-1">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <IngredientPicker
                        value={
                          ingredient.ingredientId
                            ? { id: ingredient.ingredientId, name: ingredient.name }
                            : null
                        }
                        invalid={Boolean(rowError) && !ingredient.ingredientId}
                        onInputChange={(text) =>
                          updateRow('ingredients', ingredient.key, { name: text })
                        }
                        onChange={(picked) =>
                          updateRow('ingredients', ingredient.key, {
                            ingredientId: picked?.id ?? null,
                            name: picked?.name ?? '',
                          })
                        }
                      />
                    </div>
                    <input
                      className={`input sm:w-28 ${rowError && ingredient.ingredientId ? 'input-invalid' : ''}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Количество для ${ingredient.name || 'ингредиента'}`}
                      aria-invalid={Boolean(rowError) && Boolean(ingredient.ingredientId) || undefined}
                      placeholder="Кол-во"
                      value={ingredient.amount}
                      onChange={(event) =>
                        updateRow('ingredients', ingredient.key, { amount: event.target.value })
                      }
                    />
                    <SelectInput
                      className="sm:w-28"
                      aria-label={`Единица для ${ingredient.name || 'ингредиента'}`}
                      value={ingredient.unit}
                      onChange={(event) =>
                        updateRow('ingredients', ingredient.key, { unit: event.target.value })
                      }
                    >
                      {Object.entries(unitLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </SelectInput>
                    <button
                      type="button"
                      className="btn btn-secondary shrink-0"
                      aria-label="Удалить ингредиент"
                      onClick={() => removeRow('ingredients', ingredient.key)}
                    >
                      ×
                    </button>
                  </div>

                  {rowError ? (
                    <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                      {rowError}
                    </p>
                  ) : null}
                </div>
              )
            })}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => addRow('ingredients', emptyIngredientRow())}
            >
              Добавить ингредиент
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-body">
            <FormField label="Источники" htmlFor="recipe-sources" hint="Ссылки или книги, откуда взят рецепт">
              <textarea
                id="recipe-sources"
                className="input"
                rows={2}
                value={form.sources}
                onChange={change('sources')}
              />
            </FormField>
          </div>
        </section>

        {isPropose ? (
          <section className="card">
            <div className="card-body">
              <FormField
                label="Комментарий"
                htmlFor="proposal-comment"
                required
                hint="Расскажите, что и зачем меняете: автору так проще оценить предложение"
              >
                <textarea
                  id="proposal-comment"
                  className="input"
                  rows={4}
                  maxLength={2000}
                  value={comment}
                  onChange={(event) => {
                    setComment(event.target.value)
                    setError('')
                  }}
                />
              </FormField>
            </div>
          </section>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving
              ? isPropose
                ? 'Отправляем…'
                : 'Сохраняем…'
              : isPropose
                ? 'Отправить предложение'
                : isEdit
                  ? 'Сохранить'
                  : 'Создать рецепт'}
          </button>
          <Link to={backTo} className="btn btn-secondary">
            Отмена
          </Link>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Поля со <span className="text-red-600 dark:text-red-400">*</span> обязательны
          </span>
        </div>
      </form>
    </div>
  )
}
