import { useRef, useState } from 'react'
import {
  useDeleteBookIconMutation,
  useDeleteRecipeIconMutation,
  useUploadBookIconMutation,
  useUploadRecipeIconMutation,
} from '../api/iconsApi'
import { getApiErrorMessage } from '../utils/errors'
import { validateIconFile } from '../utils/icons'
import IconImage from './IconImage'

/**
 * Загрузка и удаление иконки в форме редактирования.
 * Иконка сохраняется сразу, кнопка формы её не отправляет.
 * @param {object} props
 * @param {'book'|'recipe'} props.kind
 * @param {number|string} props.id
 * @param {string|null|undefined} props.iconUrl есть ли уже иконка
 */
export default function IconUploader({ kind, id, iconUrl }) {
  const inputRef = useRef(null)
  const isBook = kind === 'book'
  const hasIcon = Boolean(iconUrl)
  const [uploadBookIcon, { isLoading: isUploadingBook }] = useUploadBookIconMutation()
  const [deleteBookIcon, { isLoading: isDeletingBook }] = useDeleteBookIconMutation()
  const [uploadRecipeIcon, { isLoading: isUploadingRecipe }] = useUploadRecipeIconMutation()
  const [deleteRecipeIcon, { isLoading: isDeletingRecipe }] = useDeleteRecipeIconMutation()

  const [error, setError] = useState('')

  const upload = isBook ? uploadBookIcon : uploadRecipeIcon
  const remove = isBook ? deleteBookIcon : deleteRecipeIcon
  const isBusy = isUploadingBook || isDeletingBook || isUploadingRecipe || isDeletingRecipe

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    // сбрасываем input, иначе повторный выбор того же файла не вызовет change
    event.target.value = ''

    const message = validateIconFile(file)

    if (message) {
      setError(message)
      return
    }

    setError('')

    try {
      await upload({ id, file }).unwrap()
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
    }
  }

  const handleDelete = async () => {
    setError('')

    try {
      await remove(id).unwrap()
    } catch (apiError) {
      setError(getApiErrorMessage(apiError))
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {hasIcon ? (
          <IconImage
            kind={kind}
            id={id}
            iconUrl={iconUrl}
            alt="Текущая иконка"
            className="h-16 w-16"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-md border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700 dark:text-slate-500">
            Нет
          </div>
        )}

        <input
          ref={inputRef}
          id={`${kind}-icon`}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleFile}
        />

        <button
          type="button"
          className="btn btn-secondary"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
        >
          {isBusy ? 'Сохраняем…' : hasIcon ? 'Заменить иконку' : 'Загрузить иконку'}
        </button>

        {hasIcon ? (
          <button
            type="button"
            className="btn btn-secondary text-red-700 dark:text-red-300"
            disabled={isBusy}
            onClick={handleDelete}
          >
            Удалить иконку
          </button>
        ) : null}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        PNG, JPEG или WebP до 5 МБ. Иконка сохраняется сразу, отдельно нажимать «Сохранить» не нужно.
      </p>

      {error ? (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  )
}
