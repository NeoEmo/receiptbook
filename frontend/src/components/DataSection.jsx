import { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useImportDataMutation, useLazyExportDataQuery } from '../api/exportImportApi'
import { pushToast } from '../features/toast/toastSlice'
import { getApiErrorMessage } from '../utils/errors'
import { exportFileName, parseExportFile, translateImportWarnings } from '../utils/exportImport'
import ConfirmDialog from './ConfirmDialog'

/**
 * Скачивание личных данных и импорт из файла экспорта.
 * Импорт добавляет записи к существующим, дубликаты по названию пропускает сервер.
 */
export default function DataSection() {
  const dispatch = useDispatch()
  const inputRef = useRef(null)

  const [includeFavorites, setIncludeFavorites] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [importError, setImportError] = useState('')
  const [result, setResult] = useState(null)

  const [triggerExport] = useLazyExportDataQuery()
  const [importData, { isLoading: isImporting }] = useImportDataMutation()

  const handleDownload = async () => {
    setDownloadError('')
    setIsDownloading(true)

    try {
      const data = await triggerExport({ includeFavorites, anonymize: true }).unwrap()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = exportFileName()
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      dispatch(pushToast('Файл с данными скачан'))
    } catch (apiError) {
      setDownloadError(getApiErrorMessage(apiError))
    } finally {
      setIsDownloading(false)
    }
  }

  const handleFileChange = async (event) => {
    const selected = event.target.files?.[0]
    // иначе повторный выбор того же файла не вызовет change
    event.target.value = ''

    setFileError('')
    setImportError('')
    setResult(null)
    setFile(null)

    if (!selected) {
      return
    }

    const parsed = parseExportFile(await selected.text())

    if (parsed.error) {
      setFileError(parsed.error)
      return
    }

    setFile({ name: selected.name, data: parsed.data, summary: parsed.summary })
  }

  const handleImport = async () => {
    if (!file) {
      return
    }

    setImportError('')

    try {
      const summary = await importData(file.data).unwrap()
      setResult(summary)
      setFile(null)
      setConfirmOpen(false)
      dispatch(pushToast('Импорт завершён'))
    } catch (apiError) {
      setImportError(getApiErrorMessage(apiError))
    }
  }

  const warnings = translateImportWarnings(result?.warnings)

  return (
    <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Мои данные</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Скачайте копию своих книг и рецептов в JSON или перенесите данные из такого файла.
      </p>

      <div className="mt-3 space-y-4">
        <div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-300 dark:border-slate-600"
              checked={includeFavorites}
              onChange={(event) => setIncludeFavorites(event.target.checked)}
            />
            Включить избранное
          </label>

          <button
            type="button"
            className="btn btn-secondary mt-2"
            disabled={isDownloading}
            onClick={handleDownload}
          >
            {isDownloading ? 'Готовим файл…' : 'Скачать данные'}
          </button>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Файл обезличен: email не сохраняются, его можно переносить между аккаунтами.
          </p>

          {downloadError ? (
            <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
              {downloadError}
            </p>
          ) : null}
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Файл экспорта для импорта"
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => inputRef.current?.click()}
          >
            Выбрать файл для импорта
          </button>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            JSON-файл, скачанный здесь же. Данные добавятся к текущим, совпадения по названию
            пропустятся.
          </p>

          {fileError ? (
            <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
              {fileError}
            </p>
          ) : null}

          {file ? (
            <div className="mt-2 rounded-md border border-slate-200 px-3 py-2 dark:border-slate-700">
              <p className="break-all text-sm font-medium text-slate-800 dark:text-slate-100">
                {file.name}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Книг: {file.summary.books} · Рецептов: {file.summary.recipes} · Избранного:{' '}
                {file.summary.favorites}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isImporting}
                  onClick={() => {
                    setImportError('')
                    setConfirmOpen(true)
                  }}
                >
                  Импортировать
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFile(null)}
                >
                  Отменить
                </button>
              </div>
            </div>
          ) : null}

          {importError ? (
            <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
              {importError}
            </p>
          ) : null}
        </div>
      </div>

      {result ? (
        <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <p className="font-medium">Импорт завершён</p>
          <ul className="mt-1 space-y-0.5">
            <li>Книг создано: {result.booksCreated}</li>
            <li>Рецептов создано: {result.recipesCreated}</li>
            <li>Избранного добавлено: {result.favoritesAdded}</li>
            <li>Пропущено: {result.skipped}</li>
          </ul>

          {warnings.length ? (
            <div className="mt-2">
              <p className="text-xs font-medium uppercase tracking-wide">Предупреждения</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {warnings.map((warning, index) => (
                  <li key={`${index}-${warning}`} className="break-words">
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Импортировать данные?"
        description={
          file
            ? `Файл «${file.name}» добавит ${file.summary.books} книг и ${file.summary.recipes} рецептов к вашим данным. Записи с такими же названиями будут пропущены.`
            : ''
        }
        confirmLabel="Импортировать"
        busyLabel="Импортируем…"
        isBusy={isImporting}
        onConfirm={handleImport}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
