export const DRAFT_MAX_FILE_BYTES = 7 * 1024 * 1024
export const DRAFT_MAX_SCREENSHOTS = 10
export const DRAFT_SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp']

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Клиентская проверка перед загрузкой (сервер всё равно проверит сам).
 * @param {{type: string, size: number}|null|undefined} file
 * @returns {string} текст ошибки или пустая строка
 */
export function validateDraftScreenshot(file) {
  if (!file) {
    return 'Выберите файл'
  }

  if (!DRAFT_SCREENSHOT_TYPES.includes(file.type)) {
    return 'Поддерживаются PNG, JPEG и WebP'
  }

  if (file.size > DRAFT_MAX_FILE_BYTES) {
    return 'Файл больше 7 МБ'
  }

  return ''
}

/**
 * Сколько полных/начатых дней осталось до удаления черновика.
 * Сервер отдаёт абсолютное `expiresAt`, счётчик считает клиент.
 * @param {string|null|undefined} expiresAt ISO-строка без зоны
 * @param {number} [now] текущее время в миллисекундах (для тестов)
 * @returns {number|null}
 */
export function daysLeft(expiresAt, now = Date.now()) {
  if (!expiresAt) {
    return null
  }

  const time = new Date(expiresAt).getTime()

  if (Number.isNaN(time)) {
    return null
  }

  return Math.max(0, Math.ceil((time - now) / DAY_MS))
}

/**
 * Человекочитаемый размер файла.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '—'
  }

  if (bytes < 1024) {
    return `${bytes} Б`
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} КБ`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`
}
