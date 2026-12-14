import { useGetPublicConfigQuery } from '../api/configApi'
import { serverFontOptions } from '../utils/appearance'

/**
 * Шрифты, которые сервер разрешает сохранять автору книги или рецепта.
 * Источник — `GET /api/config/public` → `fontFamilies`. Пока конфиг грузится
 * или недоступен, отдаём весь локальный каталог: наборы по умолчанию совпадают.
 *
 * @returns {Array<{value: string, label: string, hint: string}>}
 */
export function useServerFonts() {
  const { data } = useGetPublicConfigQuery()

  return serverFontOptions(data?.fontFamilies)
}
