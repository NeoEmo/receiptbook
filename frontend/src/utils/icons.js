export const ICON_MAX_BYTES = 5 * 1024 * 1024

export const ICON_TYPES = ['image/png', 'image/jpeg', 'image/webp']

/**
 * Новые иконки отдаются публично по `/api/files/{uuid}` и грузятся обычным `<img>`.
 * Старые записи могут хранить `/api/books/{id}/icon` с проверкой доступа.
 * @param {string|null|undefined} iconUrl
 * @returns {boolean}
 */
export function isPublicIconUrl(iconUrl) {
  if (!iconUrl) {
    return false
  }

  return /\/api\/files\/[^/?#]+$/.test(iconUrl)
}

/**
 * Проверяет файл до отправки, чтобы не гонять заведомо неверный запрос.
 * @param {{type: string, size: number}|null|undefined} file выбранный файл
 * @returns {string} текст ошибки или пустая строка
 */
export function validateIconFile(file) {
  if (!file) {
    return 'Выберите файл'
  }

  if (!ICON_TYPES.includes(file.type)) {
    return 'Поддерживаются PNG, JPEG и WebP'
  }

  if (file.size > ICON_MAX_BYTES) {
    return 'Файл больше 5 МБ'
  }

  return ''
}
