import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCreateBookMutation, useGetBookQuery, useUpdateBookMutation } from '../api/booksApi'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import FontPicker from '../components/FontPicker'
import FormField from '../components/FormField'
import IconUploader from '../components/IconUploader'
import SelectInput from '../components/SelectInput'
import Spinner from '../components/Spinner'
import TagPicker from '../components/TagPicker'
import { useCurrentUser } from '../features/auth/useCurrentUser'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getApiErrorMessage, getFieldErrors } from '../utils/errors'
import { fontFromApi, fontToApi } from '../utils/appearance'
import { visibilityLabels } from '../utils/labels'
import { buildPatch } from '../utils/patch'
import { canEdit } from '../utils/permissions'

const EMPTY_BOOK = { title: '', description: '', visibility: 'PUBLIC', fontFamily: 'default', tags: [] }

function toForm(book) {
  return {
    title: book.title ?? '',
    description: book.description ?? '',
    visibility: book.visibility ?? 'PUBLIC',
    fontFamily: fontFromApi(book.fontFamily),
    tags: book.tags ?? [],
  }
}

function toPayload(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    visibility: form.visibility,
    fontFamily: fontToApi(form.fontFamily),
    tagIds: form.tags.map((tag) => tag.id).sort((left, right) => left - right),
  }
}

export default function BookFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useCurrentUser()

  const bookQuery = useGetBookQuery(id, { skip: !isEdit })
  const [createBook, { isLoading: isCreating }] = useCreateBookMutation()
  const [updateBook, { isLoading: isUpdating }] = useUpdateBookMutation()

  const book = bookQuery.data

  useDocumentTitle(isEdit ? 'Редактировать книгу' : 'Новая книга')
  const [form, setForm] = useState(EMPTY_BOOK)
  const [initial, setInitial] = useState(EMPTY_BOOK)
  const [loaded, setLoaded] = useState(!isEdit)
  const [error, setError] = useState('')
  const [titleError, setTitleError] = useState('')

  // данные книги приходят асинхронно — заполняем форму один раз
  if (isEdit && book && !loaded) {
    const next = toForm(book)
    setForm(next)
    setInitial(next)
    setLoaded(true)
  }

  const change = (field) => (event) => {
    setForm((previous) => ({ ...previous, [field]: event.target.value }))

    if (field === 'title') {
      setTitleError('')
    }
  }

  const heading = isEdit ? 'Редактировать книгу' : 'Новая книга'
  const isSaving = isCreating || isUpdating

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.title.trim()) {
      setTitleError('Укажите название')

      setTimeout(() => {
        const input = document.getElementById('book-title')
        input?.focus({ preventScroll: true })
        input?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }, 0)
      return
    }

    setTitleError('')

    const payload = toPayload(form)

    try {
      if (isEdit) {
        const patch = buildPatch(toPayload(initial), payload)

        if (!Object.keys(patch).length) {
          navigate(`/books/${id}`)
          return
        }

        await updateBook({ id, ...patch }).unwrap()
        dispatch(pushToast('Изменения сохранены'))
        navigate(`/books/${id}`)
        return
      }

      const created = await createBook(payload).unwrap()
      dispatch(pushToast('Книга создана'))
      navigate(`/books/${created.id}`)
    } catch (apiError) {
      const fieldErrors = getFieldErrors(apiError)

      if (fieldErrors?.title) {
        setTitleError(fieldErrors.title)

        setTimeout(() => {
          document.getElementById('book-title')?.focus()
        }, 0)
        return
      }

      setError(getApiErrorMessage(apiError))
    }
  }

  if (isEdit && bookQuery.isLoading) {
    return <Spinner />
  }

  if (isEdit && bookQuery.error) {
    if (bookQuery.error.status === 404) {
      return (
        <div className="card">
          <EmptyState
            title="Книга не найдена"
            description="Возможно, ссылка устарела или книгу удалили."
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
        <ErrorBanner error={bookQuery.error} onRetry={bookQuery.refetch} />
        <Link to="/" className="btn btn-secondary">
          Все книги
        </Link>
      </div>
    )
  }

  if (isEdit && book && !canEdit(book, user)) {
    return (
      <div className="card">
        <EmptyState
          title="Недостаточно прав"
          description="Редактировать книгу может только её автор или администратор."
          action={
            <Link to={`/books/${id}`} className="btn btn-secondary">
              К книге
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/">Книги</Link>
        {isEdit && book ? (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/books/${id}`}>{book.title}</Link>
          </>
        ) : null}
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 dark:text-slate-300">{heading}</span>
      </nav>

      <div className="card">
        <form className="card-body space-y-5" onSubmit={handleSubmit} noValidate>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{heading}</h1>

          <FormField
            label="Название"
            htmlFor="book-title"
            required
            error={titleError}
          >
            <input
              id="book-title"
              className={`input ${titleError ? 'input-invalid' : ''}`}
              type="text"
              aria-invalid={Boolean(titleError) || undefined}
              aria-required="true"
              required
              value={form.title}
              onChange={change('title')}
            />
          </FormField>

          <FormField label="Описание" htmlFor="book-description">
            <textarea
              id="book-description"
              className="input"
              rows={4}
              value={form.description}
              onChange={change('description')}
            />
          </FormField>

          {isEdit ? (
            <FormField label="Иконка" htmlFor="book-icon">
              <IconUploader kind="book" id={id} iconUrl={book?.iconUrl} />
            </FormField>
          ) : null}

          <FormField label="Видимость" htmlFor="book-visibility">
            <SelectInput
              id="book-visibility"
              value={form.visibility}
              onChange={change('visibility')}
            >
              {Object.entries(visibilityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectInput>
          </FormField>

          <FormField label="Теги" htmlFor="book-tags">
            <TagPicker
              value={form.tags}
              onChange={(tags) => setForm((previous) => ({ ...previous, tags }))}
            />
          </FormField>

          <div>
            <p className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-300">Шрифт</p>
            <FontPicker
              label="Шрифт книги"
              value={form.fontFamily}
              onChange={(value) => setForm((previous) => ({ ...previous, fontFamily: value }))}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Шрифт текста книги видят все читатели; на странице книги они могут переопределить
              его для себя.
            </p>
          </div>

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
              {isSaving ? 'Сохраняем…' : isEdit ? 'Сохранить' : 'Создать книгу'}
            </button>
            <Link to={isEdit ? `/books/${id}` : '/'} className="btn btn-secondary">
              Отмена
            </Link>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Поля со <span className="text-red-600 dark:text-red-400">*</span> обязательны
            </span>
          </div>
        </form>
      </div>
    </div>
  )
}
