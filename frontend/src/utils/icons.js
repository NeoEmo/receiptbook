export const ICON_MAX_BYTES = 5 * 1024 * 1024

export const ICON_TYPES = ['image/png', 'image/jpeg', 'image/webp']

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
