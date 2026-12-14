import { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  useAddDraftScreenshotMutation,
  useDeleteDraftMutation,
  useGetDraftQuery,
  useRemoveDraftScreenshotMutation,
} from '../api/draftsApi'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import Spinner from '../components/Spinner'
import { pushToast } from '../features/toast/toastSlice'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  DRAFT_MAX_FILE_BYTES,
  DRAFT_MAX_SCREENSHOTS,
  daysLeft,
  formatFileSize,
  validateDraftScreenshot,
} from '../utils/drafts'
import { getApiErrorMessage } from '../utils/errors'
import { formatDateTime, plural } from '../utils/format'

function daysLabel(days) {
  if (days === null) {
    return 'срок неизвестен'
  }

  if (days <= 0) {
    return 'удаляется сегодня'
  }

  return `осталось ${days} ${plural(days, 'день', 'дня', 'дней')}`
}

export default function RecipeDraftPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const inputRef = useRef(null)

  const { data: draft, isLoading, error, refetch } = useGetDraftQuery(id)
  const [addScreenshot] = useAddDraftScreenshotMutation()
  const [removeScreenshot] = useRemoveDraftScreenshotMutation()
  const [deleteDraft, { isLoading: isDeletingDraft }] = useDeleteDraftMutation()

  const [uploadError, setUploadError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [screenshotTarget, setScreenshotTarget] = useState(null)
  const [isRemovingScreenshot, setIsRemovingScreenshot] = useState(false)
  const [removeScreenshotError, setRemoveScreenshotError] = useState('')
  const [isDraftDialogOpen, setDraftDialogOpen] = useState(false)
  const [deleteDraftError, setDeleteDraftError] = useState('')

  useDocumentTitle(draft ? `Черновик #${draft.id}` : 'Черновик')

  const screenshots = draft?.screenshots ?? []
  const days = daysLeft(draft?.expiresAt)
  const isExpiringSoon = days !== null && days <= 7

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''

    if (!files.length || !draft) {
      return
    }

    setUploadError('')

    const free = DRAFT_MAX_SCREENSHOTS - screenshots.length

    if (free <= 0) {
      setUploadError(
        `В черновике уже ${DRAFT_MAX_SCREENSHOTS} скриншотов — больше добавить нельзя`,
      )
      return
    }

    const selected = files.slice(0, free)

    if (files.length > free) {
      setUploadError(
        `Лимит — ${DRAFT_MAX_SCREENSHOTS} скриншотов. Загружаются первые ${selected.length}.`,
      )
    }

    for (const file of selected) {
      const message = validateDraftScreenshot(file)

      if (message) {
        setUploadError(message)
        return
      }
    }

    setIsUploading(true)

    try {
      for (let index = 0; index < selected.length; index += 1) {
        setUploadProgress(`Загружаем ${index + 1} из ${selected.length}…`)
        await addScreenshot({ id: draft.id, file: selected[index] }).unwrap()
      }

      if (selected.length > 1) {
        dispatch(pushToast('Скриншоты добавлены'))
      }
    } catch (apiError) {
      setUploadError(getApiErrorMessage(apiError))
    } finally {
      setIsUploading(false)
      setUploadProgress('')
    }
  }

  const handleRemoveScreenshot = async () => {
    if (!screenshotTarget || !draft) {
      return
    }

    setRemoveScreenshotError('')
    setIsRemovingScreenshot(true)

    try {
      await removeScreenshot({
        id: draft.id,
        screenshotId: screenshotTarget.id,
      }).unwrap()
      dispatch(pushToast('Скриншот удалён'))
      setScreenshotTarget(null)
    } catch (apiError) {
      setRemoveScreenshotError(getApiErrorMessage(apiError))
    } finally {
      setIsRemovingScreenshot(false)
    }
  }

  const handleDeleteDraft = async () => {
    if (!draft) {
      return
    }

    setDeleteDraftError('')

    try {
      await deleteDraft(draft.id).unwrap()
      dispatch(pushToast('Черновик удалён'))
      navigate('/recipe-drafts', { replace: true })
    } catch (apiError) {
      setDeleteDraftError(getApiErrorMessage(apiError))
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
            title="Черновик не найден"
            description="Возможно, срок хранения истёк или черновик уже удалили."
            action={
              <Link to="/recipe-drafts" className="btn btn-secondary">
                Все черновики
              </Link>
            }
          />
        </div>
      )
    }

    return (
      <div>
        <ErrorBanner error={error} onRetry={refetch} />
        <Link to="/recipe-drafts" className="btn btn-secondary">
          Все черновики
        </Link>
      </div>
    )
  }

  if (!draft) {
    return null
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/">Книги</Link>
        <span aria-hidden="true">/</span>
        <Link to="/recipe-drafts">Черновики</Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-700 dark:text-slate-300">Черновик #{draft.id}</span>
      </nav>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Черновик #{draft.id}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {screenshots.length}{' '}
            {plural(screenshots.length, 'скриншот', 'скриншота', 'скриншотов')} · создан{' '}
            {formatDateTime(draft.createdAt)} · удалится {formatDateTime(draft.expiresAt)}
          </p>
        </div>

        <span
          className={
            isExpiringSoon
              ? 'badge bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
              : 'badge'
          }
        >
          {daysLabel(days)}
        </span>
      </div>

      {isExpiringSoon ? (
        <p
          role="status"
          className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          Черновик скоро удалится: {daysLabel(days)}. Перенесите нужное в рецепт.
        </p>
      ) : null}

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Скриншоты</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              PNG, JPEG или WebP до 7 МБ, не больше {DRAFT_MAX_SCREENSHOTS} штук.
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="sr-only"
            aria-label="Скриншоты черновика"
            onChange={handleFiles}
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={isUploading || screenshots.length >= DRAFT_MAX_SCREENSHOTS}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? uploadProgress || 'Загружаем…' : 'Добавить скриншоты'}
          </button>
        </div>

        {uploadError ? (
          <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
            {uploadError}
          </p>
        ) : null}

        {screenshots.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {screenshots.map((screenshot) => (
              <figure key={screenshot.id} className="card overflow-hidden">
                <a href={screenshot.url} target="_blank" rel="noreferrer" className="block">
                  <img
                    src={screenshot.url}
                    alt={`Скриншот ${screenshot.sortOrder}`}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </a>
                <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    #{screenshot.sortOrder} · {formatFileSize(screenshot.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    className="text-red-700 underline-offset-2 hover:underline dark:text-red-400"
                    onClick={() => {
                      setRemoveScreenshotError('')
                      setScreenshotTarget(screenshot)
                    }}
                  >
                    Удалить
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="card">
            <EmptyState
              title="Скриншотов пока нет"
              description="Загрузите изображения рецепта — они будут храниться в черновике 31 день."
            />
          </div>
        )}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <Link to="/recipe-drafts" className="btn btn-secondary">
          Все черновики
        </Link>
        <button
          type="button"
          className="btn bg-red-700 text-white hover:bg-red-800"
          onClick={() => {
            setDeleteDraftError('')
            setDraftDialogOpen(true)
          }}
        >
          Удалить черновик
        </button>
      </div>

      <ConfirmDialog
        open={Boolean(screenshotTarget)}
        title="Удалить скриншот?"
        description={
          screenshotTarget
            ? `Страница #${screenshotTarget.sortOrder} будет удалена из черновика.`
            : ''
        }
        isBusy={isRemovingScreenshot}
        error={removeScreenshotError}
        onConfirm={handleRemoveScreenshot}
        onCancel={() => {
          setScreenshotTarget(null)
          setRemoveScreenshotError('')
        }}
      />

      <ConfirmDialog
        open={isDraftDialogOpen}
        title="Удалить черновик?"
        description={`Черновик #${draft.id} и все его скриншоты будут удалены без возможности восстановления.`}
        isBusy={isDeletingDraft}
        error={deleteDraftError}
        onConfirm={handleDeleteDraft}
        onCancel={() => {
          setDraftDialogOpen(false)
          setDeleteDraftError('')
        }}
      />
    </div>
  )
}
